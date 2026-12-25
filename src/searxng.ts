import { Context, Effect, Layer, Schema, flow } from "effect";
import {
  HttpClient,
  HttpClientError,
  HttpClientRequest,
  HttpClientResponse,
} from "effect/http";
import { SERVICE_NAME, PLUGIN_NAME } from "./constants";

// SearXNG response schema for relevant json fields
// see https://docs.searxng.org/dev/result_types/main/mainresult.html#searx.result_types._base.MainResult
const SearxngResponse = Schema.Struct({
  results: Schema.Array(
    Schema.Struct({
      url: Schema.String,
      title: Schema.NullOr(Schema.String),
      content: Schema.NullOr(Schema.String),
      publishedDate: Schema.NullOr(Schema.DateTimeUtcFromString),
    }),
  ),
});

// response type
export type SearxngResponse = Schema.Schema.Type<typeof SearxngResponse>;

export class SearXNG extends Context.Service<
  SearXNG,
  {
    readonly search: (
      text: string,
    ) => Effect.Effect<
      SearxngResponse,
      HttpClientError.HttpClientError | Schema.SchemaError
    >;
  }
>()(`service/${SERVICE_NAME}`) {
  static readonly layer = (
    url: string,
  ): Layer.Layer<SearXNG, never, HttpClient.HttpClient> =>
    Layer.effect(
      SearXNG,
      Effect.gen(function* () {
        // Shared HTTP client for this service: the SearXNG-specific middleware
        // is applied once to every request made through it.
        //
        // SearXNG's limiter (botdetection) returns 429 unless the request looks
        // like a browser: Accept must include text/html, Accept-Language must be
        // set and Accept-Encoding must include gzip or deflate.
        const client = (yield* HttpClient.HttpClient).pipe(
          HttpClient.mapRequest(
            flow(
              HttpClientRequest.accept(
                "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
              ),
              HttpClientRequest.setHeader("Accept-Language", "en-US,en;q=0.9"),
              HttpClientRequest.setHeader("Accept-Encoding", "gzip, deflate"),
              HttpClientRequest.setHeader("User-Agent", PLUGIN_NAME),
            ),
          ),
          HttpClient.filterStatusOk,
        );

        const search = Effect.fn(`${SERVICE_NAME}.search`)(function* (
          text: string,
        ) {
          return yield* Effect.scoped(
            HttpClient.withScope(client)
              .get(url, { urlParams: { q: text, format: "json" } })
              .pipe(
                Effect.flatMap(
                  HttpClientResponse.schemaBodyJson(SearxngResponse),
                ),
              ),
          );
        });

        return SearXNG.of({ search });
      }),
    );
}
