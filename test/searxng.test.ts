import { describe, expect, test } from "bun:test";
import { DateTime, Effect, Layer, Schema } from "effect";
import {
  HttpClient,
  HttpClientError,
  HttpClientRequest,
  HttpClientResponse,
} from "effect/http";
import { SearXNG } from "../src/searxng";

const TEST_URL = new URL("http://searxng.test");

// Minimal valid SearXNG payload: one complete result and one with null fields.
const PAYLOAD = {
  results: [
    {
      url: "https://example.com/article",
      title: "Example article",
      content: "Some content about Effect",
      publishedDate: "2026-01-02T03:04:05Z",
    },
    {
      url: "https://example.com/other",
      title: null,
      content: null,
      publishedDate: null,
    },
  ],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

// Build a SearXNG layer backed by a fake HttpClient that records the requests
// it receives and answers them with the Response produced by `respond`.
const makeTestLayer = (respond: (url: URL) => Response) => {
  const captured: Array<{
    request: HttpClientRequest.HttpClientRequest;
    url: URL;
  }> = [];
  const layer = SearXNG.layer(TEST_URL).pipe(
    Layer.provide(
      Layer.succeed(
        HttpClient.HttpClient,
        HttpClient.make((request, url) => {
          captured.push({ request, url });
          return Effect.sync(() =>
            HttpClientResponse.fromWeb(request, respond(url)),
          );
        }),
      ),
    ),
  );
  return { layer, captured };
};

const search = (text: string) =>
  Effect.gen(function* () {
    const searxng = yield* SearXNG;
    return yield* searxng.search(text);
  });

describe("SearXNG", () => {
  test("decodes a valid SearXNG response", async () => {
    const { layer } = makeTestLayer(() => json(PAYLOAD));
    const result = await Effect.runPromise(
      search("effect").pipe(Effect.provide(layer)),
    );
    expect(result.results).toHaveLength(2);
    const [first, second] = result.results;
    expect(first?.url).toBe("https://example.com/article");
    expect(first?.title).toBe("Example article");
    expect(first?.content).toBe("Some content about Effect");
    expect(first?.publishedDate).not.toBeNull();
    expect(DateTime.toEpochMillis(first!.publishedDate!)).toBe(
      Date.parse("2026-01-02T03:04:05Z"),
    );
    expect(second?.url).toBe("https://example.com/other");
    expect(second?.title).toBeNull();
    expect(second?.content).toBeNull();
    expect(second?.publishedDate).toBeNull();
  });

  test("requests the configured URL with the query and format params", async () => {
    const { layer, captured } = makeTestLayer(() => json(PAYLOAD));
    await Effect.runPromise(search("effect ts").pipe(Effect.provide(layer)));
    expect(captured).toHaveLength(1);
    const { url } = captured[0]!;
    expect(url.origin).toBe("http://searxng.test");
    expect(url.pathname).toBe("/");
    expect(url.searchParams.get("q")).toBe("effect ts");
    expect(url.searchParams.get("format")).toBe("json");
  });

  test("applies the SearXNG middleware headers", async () => {
    const { layer, captured } = makeTestLayer(() => json(PAYLOAD));
    await Effect.runPromise(search("effect").pipe(Effect.provide(layer)));
    const { request } = captured[0]!;
    expect(request.headers["accept"]).toContain("text/html");
    expect(request.headers["accept-language"]).toBe("en-US,en;q=0.9");
    expect(request.headers["accept-encoding"]).toContain("gzip");
    expect(request.headers["user-agent"]).toBe(
      "@magicdgs/opencode-websearch-searxng",
    );
  });

  test("fails with HttpClientError on a non-2xx status", async () => {
    const { layer } = makeTestLayer(() => json({ error: "rate limited" }, 429));
    let error: unknown;
    try {
      await Effect.runPromise(search("effect").pipe(Effect.provide(layer)));
    } catch (cause) {
      error = cause;
    }
    expect(error).toBeInstanceOf(HttpClientError.HttpClientError);
    const reason = (error as HttpClientError.HttpClientError).reason;
    expect(reason).toBeInstanceOf(HttpClientError.StatusCodeError);
    expect((reason as HttpClientError.StatusCodeError).response.status).toBe(
      429,
    );
  });

  test("fails with Schema.SchemaError when the payload does not match", async () => {
    const { layer } = makeTestLayer(() => json({ results: "not-an-array" }));
    let error: unknown;
    try {
      await Effect.runPromise(search("effect").pipe(Effect.provide(layer)));
    } catch (cause) {
      error = cause;
    }
    expect(error).toBeInstanceOf(Schema.SchemaError);
  });

  test("decodes an empty result list", async () => {
    const { layer } = makeTestLayer(() => json({ results: [] }));
    const result = await Effect.runPromise(
      search("nothing").pipe(Effect.provide(layer)),
    );
    expect(result.results).toEqual([]);
  });

  test("shares one HTTP client across searches", async () => {
    const { layer, captured } = makeTestLayer(() => json(PAYLOAD));
    const program = Effect.gen(function* () {
      const searxng = yield* SearXNG;
      yield* searxng.search("first");
      yield* searxng.search("second");
    });
    await Effect.runPromise(program.pipe(Effect.provide(layer)));
    expect(captured.map((entry) => entry.url.searchParams.get("q"))).toEqual([
      "first",
      "second",
    ]);
  });
});
