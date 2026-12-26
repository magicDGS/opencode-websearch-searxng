import { describe, expect, test } from "bun:test";
import { getOptions, type PluginOptions } from "../src/options";
import { SchemaError } from "effect/Schema";

const EXPECTED_DEFAULT = {
  url: new URL("http://localhost:8888"),
  maxResults: 8,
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
});
