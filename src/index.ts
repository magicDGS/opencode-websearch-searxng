import { Plugin } from "@opencode/plugin/effect"
import { Effect } from "effect"

export default Plugin.define({
  id: "websearch-searxng",
  effect: (ctx) =>
    Effect.gen(function* () {
      yield* Effect.log("loading websearch-searxng plugin")
      yield* Effect.addFinalizer(() => Effect.log("unloading websearch-searxng plugin"))
    }),
})