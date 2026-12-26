import { Effect, Layer } from "effect";
import type { RateLimitOptions } from "./options";
import { RateLimiter as PersistedRateLimiter } from "effect/persistence";
import { PLUGIN_ID } from "./constants";

export interface RateLimiter {
  readonly apply: <A, E, R>(
    self: Effect.Effect<A, E, R>,
  ) => Effect.Effect<A, E, R>;
}

const noop: RateLimiter = {
  apply: (self) => self,
};

export const effect = (
  rateLimit: RateLimitOptions | false,
): Effect.Effect<RateLimiter> => {
  // No-op rate limiter if not configured
  if (!rateLimit) {
    return Effect.succeed(noop);
  }

  return Effect.gen(function* () {
    const withLimiter = yield* PersistedRateLimiter.makeWithRateLimiter;

    const apply = <A, E, R>(
      self: Effect.Effect<A, E, R>,
    ): Effect.Effect<A, E, R> =>
      self.pipe(
        withLimiter({
          key: PLUGIN_ID,
          limit: rateLimit.request,
          window: rateLimit.duration,
          algorithm: "token-bucket",
          onExceeded: "delay",
        }),
        Effect.orDie,
      );
    return { apply } satisfies RateLimiter;
  }).pipe(
    Effect.provide(
      PersistedRateLimiter.layer.pipe(
        Layer.provide(PersistedRateLimiter.layerStoreMemory),
      ),
    ),
  );
};
