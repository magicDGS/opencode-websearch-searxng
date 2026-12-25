export interface PluginOptions {
  url?: string;
  maxResults?: number;
}

const DEFAULTS: Required<PluginOptions> = {
  url: "http://localhost:8888",
  maxResults: 8,
};

export const getOptions = (
  options?: PluginOptions,
): Required<PluginOptions> => {
  const instance: Required<PluginOptions> = { ...DEFAULTS };
  if (options?.url !== undefined) {
    if (typeof options.url !== "string" || options.url.trim() === "") {
      throw new Error(
        'Invalid plugin option "url": must be a non-empty string',
      );
    }
    instance.url = options.url;
  }
  if (options?.maxResults !== undefined) {
    if (!Number.isInteger(options.maxResults) || options.maxResults <= 0) {
      throw new Error(
        'Invalid plugin option "maxResults": must be a positive integer',
      );
    }
    instance.maxResults = options.maxResults;
  }
  return instance;
};
