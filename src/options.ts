import { Schema } from "effect";

const PositiveIntSchema = Schema.Int.check(Schema.isGreaterThan(0));

const PluginOptionsSchema = Schema.Struct({
  url: Schema.optional(Schema.URLFromString),
  maxResults: Schema.optional(PositiveIntSchema),
});
export type PluginOptions = Schema.Schema.Type<typeof PluginOptionsSchema>;

const DEFAULTS: Required<PluginOptions> = {
  url: new URL("http://localhost:8888"),
  maxResults: 8,
};

export const getOptions = (input: unknown): Required<PluginOptions> => {
  if (input === undefined) return DEFAULTS;

  const options = Schema.decodeUnknownSync(PluginOptionsSchema)(input);

  const definedProps: Partial<Required<PluginOptions>> = Object.fromEntries(
    Object.entries(options).filter(([, v]) => v !== undefined),
  );

  return { ...DEFAULTS, ...definedProps };
};
