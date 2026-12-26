import { Duration, Effect, Schema, SchemaGetter, SchemaIssue } from "effect";
import ms from "ms";

const DurationHumanFriendlySchema = Schema.String.pipe(
  Schema.decodeTo(Schema.Duration, {
    decode: SchemaGetter.transformEffect((value) => {
      const parsed = ms(value as ms.StringValue);

      if (parsed === undefined || parsed <= 0) {
        return Effect.fail(
          new SchemaIssue.InvalidValue({
            message: "Expected a valid, non-negative duration",
          }),
        );
      }

      return Effect.succeed(Duration.millis(parsed));
    }),
    encode: SchemaGetter.transform((duration) => Duration.format(duration)),
  }),
);
const PositiveIntSchema = Schema.Int.check(Schema.isGreaterThan(0));

const RateLimitOptionsSchema = Schema.Struct({
  request: PositiveIntSchema,
  duration: DurationHumanFriendlySchema,
});
export type RateLimitOptions = Schema.Schema.Type<
  typeof RateLimitOptionsSchema
>;

const PluginOptionsSchema = Schema.Struct({
  url: Schema.optional(Schema.URLFromString),
  maxResults: Schema.optional(PositiveIntSchema),
  rateLimit: Schema.optional(
    Schema.Union([Schema.Literal(false), RateLimitOptionsSchema]),
  ),
});
export type PluginOptions = Schema.Schema.Type<typeof PluginOptionsSchema>;

const DEFAULTS: Required<PluginOptions> = {
  url: new URL("http://localhost:8888"),
  maxResults: 8,
  rateLimit: {
    request: 1,
    duration: Schema.decodeSync(DurationHumanFriendlySchema)("1s"),
  },
};

export const getOptions = (input: unknown): Required<PluginOptions> => {
  if (input === undefined) return DEFAULTS;

  const options = Schema.decodeUnknownSync(PluginOptionsSchema)(input);

  const definedProps: Partial<Required<PluginOptions>> = Object.fromEntries(
    Object.entries(options).filter(([, v]) => v !== undefined),
  );

  return { ...DEFAULTS, ...definedProps };
};
