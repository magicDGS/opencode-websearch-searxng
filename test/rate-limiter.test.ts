import { describe, expect, test } from "bun:test";
import { Duration, Effect } from "effect";
import { effect as rateLimiterEffect } from "../src/rate-limiter";

describe("RateLimiter", () => {
  test("no-op when rateLimit is false", async () => {
    const rateLimiter = await Effect.runPromise(rateLimiterEffect(false));
    const result = await Effect.runPromise(
      rateLimiter.apply(Effect.succeed("test")),
    );
    expect(result).toBe("test");
  });

  test("limits to 1 request per second", async () => {
    const rateLimiter = await Effect.runPromise(
      rateLimiterEffect({
        request: 1,
        duration: Duration.fromInputUnsafe("1 second"),
      }),
    );

    // Create 2 effects that just record the time
    // With rate limit of 1 per second, they should start ~1000ms apart
    const effects = [
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
    ];

    const start = Date.now();
    const results = await Effect.runPromise(
      Effect.all(effects, { concurrency: "unbounded" }),
    );
    const elapsed = Date.now() - start;

    expect(results.length).toBe(2);
    const sorted = [...results].sort((a, b) => a - b);
    // First request should start immediately (within 50ms of start)
    expect(sorted[0]! - start).toBeLessThan(50);
    // Second request should start at least 900ms after the first
    expect(sorted[1]! - sorted[0]!).toBeGreaterThanOrEqual(900);
    // Total elapsed should be ~1000ms, allow generous tolerance
    expect(elapsed).toBeGreaterThanOrEqual(900);
    expect(elapsed).toBeLessThan(1200);
  });

  test("limits to 2 requests per second", async () => {
    const rateLimiter = await Effect.runPromise(
      rateLimiterEffect({
        request: 2,
        duration: Duration.fromInputUnsafe("1 second"),
      }),
    );

    // Create 4 effects that just record the time
    // Token bucket with limit 2 and window 1s starts full with 2 tokens and
    // refills 1 token every 500ms. The first 2 requests burst immediately
    // (consuming the initial tokens), then each subsequent request waits for
    // a refill (~500ms each).
    const effects = [
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
    ];

    const start = Date.now();
    const results = await Effect.runPromise(
      Effect.all(effects, { concurrency: "unbounded" }),
    );
    const elapsed = Date.now() - start;

    expect(results.length).toBe(4);
    const sorted = [...results].sort((a, b) => a - b);
    // First two requests should execute immediately (burst of 2)
    expect(sorted[0]! - start).toBeLessThan(50);
    expect(sorted[1]! - sorted[0]!).toBeLessThan(50);
    // Third request should start at least 450ms after the second (waited for refill)
    expect(sorted[2]! - sorted[1]!).toBeGreaterThanOrEqual(450);
    // Fourth request should start at least 450ms after the third
    expect(sorted[3]! - sorted[2]!).toBeGreaterThanOrEqual(450);
    // Total elapsed should be ~1000ms, allow generous tolerance
    expect(elapsed).toBeGreaterThanOrEqual(900);
    expect(elapsed).toBeLessThan(1200);
  });

  test("limits to 5 requests per second", async () => {
    const rateLimiter = await Effect.runPromise(
      rateLimiterEffect({
        request: 5,
        duration: Duration.fromInputUnsafe("1 second"),
      }),
    );

    // Create 8 effects that just record the time
    // Token bucket with limit 5 and window 1s starts full with 5 tokens and
    // refills 1 token every 200ms. The first 5 requests burst immediately
    // (consuming the initial tokens), then each subsequent request waits for
    // a refill (~200ms each).
    const effects = [
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
    ];

    const start = Date.now();
    const results = await Effect.runPromise(
      Effect.all(effects, { concurrency: "unbounded" }),
    );
    const elapsed = Date.now() - start;

    expect(results.length).toBe(8);
    const sorted = [...results].sort((a, b) => a - b);
    // First 5 requests should execute immediately (burst of 5)
    expect(sorted[0]! - start).toBeLessThan(50);
    for (let i = 1; i < 5; i++) {
      expect(sorted[i]! - sorted[i - 1]!).toBeLessThan(50);
    }
    // Each subsequent request should wait for a refill (~200ms each)
    expect(sorted[5]! - start).toBeGreaterThanOrEqual(150);
    expect(sorted[6]! - sorted[5]!).toBeGreaterThanOrEqual(150);
    expect(sorted[7]! - sorted[6]!).toBeGreaterThanOrEqual(150);
    // Total elapsed should be ~600ms (burst + 3 refills), allow generous tolerance
    expect(elapsed).toBeGreaterThanOrEqual(500);
    expect(elapsed).toBeLessThan(900);
  });

  test("respects custom duration", async () => {
    const rateLimiter = await Effect.runPromise(
      rateLimiterEffect({
        request: 1,
        duration: Duration.fromInputUnsafe("500 millis"),
      }),
    );

    // Create 2 effects that just record the time
    // With rate limit of 1 per 500ms, they should start ~500ms apart
    const effects = [
      rateLimiter.apply(Effect.sync(() => Date.now())),
      rateLimiter.apply(Effect.sync(() => Date.now())),
    ];

    const start = Date.now();
    const results = await Effect.runPromise(
      Effect.all(effects, { concurrency: "unbounded" }),
    );
    const elapsed = Date.now() - start;

    expect(results.length).toBe(2);
    const sorted = [...results].sort((a, b) => a - b);
    // First request should start immediately (within 50ms of start)
    expect(sorted[0]! - start).toBeLessThan(50);
    // Second request should start at least 450ms after the first
    expect(sorted[1]! - sorted[0]!).toBeGreaterThanOrEqual(450);
    // Total elapsed should be ~500ms, allow generous tolerance
    expect(elapsed).toBeGreaterThanOrEqual(450);
    expect(elapsed).toBeLessThan(700);
  });
});
