import { describe, expect, test } from "bun:test";
import { getOptions } from "../src/options";

describe("getOptions", () => {
  test("returns defaults when no options are given", () => {
    expect(getOptions()).toEqual({
      url: "http://localhost:8888",
      maxResults: 8,
    });
  });

  test("returns defaults when options are empty", () => {
    expect(getOptions({})).toEqual({
      url: "http://localhost:8888",
      maxResults: 8,
    });
  });

  test("overrides url and keeps the default maxResults", () => {
    expect(getOptions({ url: "http://searxng.example.com:8080" })).toEqual({
      url: "http://searxng.example.com:8080",
      maxResults: 8,
    });
  });

  test("overrides maxResults and keeps the default url", () => {
    expect(getOptions({ maxResults: 3 })).toEqual({
      url: "http://localhost:8888",
      maxResults: 3,
    });
  });

  test("throws on an empty url", () => {
    expect(() => getOptions({ url: "" })).toThrow("url");
  });

  test("throws on a whitespace-only url", () => {
    expect(() => getOptions({ url: "   " })).toThrow("url");
  });

  test("throws on a non-positive maxResults", () => {
    expect(() => getOptions({ maxResults: 0 })).toThrow("maxResults");
    expect(() => getOptions({ maxResults: -1 })).toThrow("maxResults");
  });

  test("throws on a non-integer maxResults", () => {
    expect(() => getOptions({ maxResults: 3.5 })).toThrow("maxResults");
    expect(() => getOptions({ maxResults: Number.NaN })).toThrow("maxResults");
    expect(() => getOptions({ maxResults: Number.POSITIVE_INFINITY })).toThrow(
      "maxResults",
    );
  });
});
