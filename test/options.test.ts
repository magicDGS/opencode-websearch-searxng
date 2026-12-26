import { describe, expect, test } from "bun:test";
import { getOptions, type PluginOptions } from "../src/options";
import { Duration } from "effect";
import { SchemaError } from "effect/Schema";

const EXPECTED_DEFAULT = {
  url: new URL("http://localhost:8888"),
  maxResults: 8,
  rateLimit: {
    request: 1,
    duration: Duration.fromInputUnsafe("1 second"),
  },
} satisfies Required<PluginOptions>;

describe("getOptions", () => {
  test("returns defaults when no options are given", () => {
    expect(getOptions(undefined)).toEqual(EXPECTED_DEFAULT);
  });

  test("returns defaults when options are empty", () => {
    expect(getOptions({})).toEqual(EXPECTED_DEFAULT);
  });

  test("overrides url and keeps the default maxResults", () => {
    expect(getOptions({ url: "http://searxng.example.com:8080" })).toEqual({
      ...EXPECTED_DEFAULT,
      url: new URL("http://searxng.example.com:8080"),
    });
  });

  test("overrides maxResults and keeps the default url", () => {
    expect(getOptions({ maxResults: 3 })).toEqual({
      ...EXPECTED_DEFAULT,
      maxResults: 3,
    });
  });

  test("throws on an empty url", () => {
    expect(() => getOptions({ url: "" })).toThrow(SchemaError);
  });

  test("throws on a whitespace-only url", () => {
    expect(() => getOptions({ url: "   " })).toThrow(SchemaError);
  });

  test("throws on a non-positive maxResults", () => {
    expect(() => getOptions({ maxResults: 0 })).toThrow(SchemaError);
    expect(() => getOptions({ maxResults: -1 })).toThrow(SchemaError);
  });

  test("throws on a non-integer maxResults", () => {
    expect(() => getOptions({ maxResults: 3.5 })).toThrow(SchemaError);
    expect(() => getOptions({ maxResults: Number.NaN })).toThrow(SchemaError);
    expect(() => getOptions({ maxResults: Number.POSITIVE_INFINITY })).toThrow(
      SchemaError,
    );
  });

  test("accept disable rateLimit options", () => {
    const result = getOptions({ rateLimit: false });
    expect(result).toEqual({
      ...EXPECTED_DEFAULT,
      rateLimit: false,
    });
  });

  test("accepts valid rateLimit options", () => {
    const result = getOptions({
      rateLimit: { request: 5, duration: "1ms" },
    });
    expect(result).toEqual({
      ...EXPECTED_DEFAULT,
      rateLimit: {
        request: 5,
        duration: Duration.fromInputUnsafe("1 millis"),
      },
    });
  });

  test("accepts decimal rateLimit.duration", () => {
    const result = getOptions({
      rateLimit: { request: 5, duration: "0.5ms" },
    });
    expect(result).toEqual({
      ...EXPECTED_DEFAULT,
      rateLimit: {
        request: 5,
        duration: Duration.fromInputUnsafe("0.5 millis"),
      },
    });
  });

  test("throws on non-positive rateLimit.request", () => {
    expect(() =>
      getOptions({ rateLimit: { request: 0, duration: "1ms" } }),
    ).toThrow(SchemaError);
    expect(() =>
      getOptions({ rateLimit: { request: -1, duration: "1ms" } }),
    ).toThrow(SchemaError);
  });

  test("throws on non-integer rateLimit.request", () => {
    expect(() =>
      getOptions({ rateLimit: { request: 3.5, duration: "1ms" } }),
    ).toThrow(SchemaError);
    expect(() =>
      getOptions({ rateLimit: { request: Number.NaN, duration: "1ms" } }),
    ).toThrow(SchemaError);
  });

  test("throws on negative request.duration", () => {
    expect(() =>
      getOptions({ rateLimit: { request: 1, duration: "0ms" } }),
    ).toThrow(SchemaError);
    expect(() =>
      getOptions({ rateLimit: { request: 1, duration: "-1ms" } }),
    ).toThrow(SchemaError);
  });

  test("throws on invalid request.duration", () => {
    expect(() =>
      getOptions({ rateLimit: { request: 1, duration: "not-a-duration" } }),
    ).toThrow(SchemaError);
  });
});
