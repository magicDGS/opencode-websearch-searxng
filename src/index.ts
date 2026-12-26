import { Plugin, WebSearch } from "@opencode/plugin/effect";
import { Context, DateTime, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { getOptions } from "./options";
import { WEBSEARCH_ID, SERVICE_NAME, PLUGIN_ID } from "./constants";
import { SearXNG, type SearxngResponse } from "./searxng";
import { effect as rateLimiterEffect } from "./rate-limiter";

const parseSearxngResponse = (
  response: SearxngResponse,
  maxResults: number,
): WebSearch.Result[] => {
  return response.results.slice(0, maxResults).map((item) => ({
    url: item.url,
    ...(item.title ? { title: item.title } : {}),
    ...(item.content ? { content: item.content } : {}),
    time: item.publishedDate
      ? { published: DateTime.toEpochMillis(item.publishedDate) }
      : {},
  }));
};

// define the plugin for websearch-searxng, which registers a websearch provider
export default Plugin.define({
  id: PLUGIN_ID,
  effect: Effect.fn(`WebSearch.${WEBSEARCH_ID}`)(function* (ctx) {
    yield* Effect.logInfo(`${PLUGIN_ID} loading`);
    const options = getOptions(ctx.options);
    // Build the service once at plugin load, so every search shares a single
    // HTTP client instance.
    const searxng = Context.get(
      yield* Layer.build(
        SearXNG.layer(options.url).pipe(Layer.provide(FetchHttpClient.layer)),
      ),
      SearXNG,
    );
    // Create the rate limiter from the options to be apply to the query
    const rateLimiter = yield* rateLimiterEffect(options.rateLimit);

    yield* ctx.websearch.transform((editor) => {
      editor.add({
        id: WEBSEARCH_ID,
        name: SERVICE_NAME,
        execute: ({ query }) =>
          Effect.map(rateLimiter.apply(searxng.search(query)), (response) =>
            parseSearxngResponse(response, options.maxResults),
          ),
      });
    });
    // log that the plugin is loaded
    yield* Effect.logInfo(
      `${PLUGIN_ID} loaded - set '${WEBSEARCH_ID}' in your websearch to use it`,
    );
  }),
});
