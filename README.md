# opencode-websearch-searxng

OpenCode plugin that adds a [SearXNG](https://docs.searxng.org/) websearch provider.

Features include:

- WebSearch engine extension using json API from SearXNG
- Add headers to be used with SearXNG server's limiter
- Max number of results could be changed to support more than the default's
  from other opencode's WebSearch engines
- Rate limiting: limit the number concurrent requests during a time period

## Requirements

- OpenCode V2 (the plugin uses the Effect plugin API from `@opencode/plugin/effect`).
- A SearXNG instance with the `json` output format enabled.

## Installation

No installation is provided from NPM, but from github directly using one of the following package names
(see [official docs](https://opencode.ai/docs/plugins/#manage)):

- `github:magicdgs/opencode-websearch-searxng` (append `#vX.X.X` to pin a specific version)
- `git+ssh://git@github.com/magicdgs/opencode-websearch-searxng.git` (append `)

> [!NOTE]
> You can append to any of the package names `#vX.X.X` to pin to a specific version,
> or `#main` to use the latest unreleased changes.

For example, to add the pinned `v0.1.0`:

```bash
opencode plugin add github:magicdgs/opencode-websearch-searxng#v0.1.0
```

The, configure it as your default websearch provider by setting in `opencode.jsonc`
(see [official docs](https://opencode.ai/docs/websearch/)):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  ...
  "websearch": {
    "provider": "searxng",
  }
  ...
}
```

> [!TIP]
> If the plugin is included, but `websearch.provider` is not set,
> the provider is available for the `random` provider.

## Configuration

The plugin can be configured through plugin `options` (default values are shown):

```jsonc
{
  ...
  "plugins": [
    ...
    {
      "package": "github:magicdgs/opencode-websearch-searxng",
      "options": {
        "url": "http://localhost:8888",
        "maxResults": 8,
        // "rateLimit": false // disable rate limit
        "rateLimit": {
          "request": 1,
          "duration": "1s"
        }
      }
    }
    ...
  ]
  ...
}
```

> [!WARNING]
> Invalid options make the plugin fail to load:
>
> - `url` must be a non-empty string
> - `maxResults` must be a positive integer
> - `rateLimit.request` must be a positive integer
> - `rateLimit.duration` must be a positive duration.

### Rate limiting options

Rate limiting is enabled by default (1 request/s). The plugin follows a bucket-based rate limiter,
allowing the configured number of requests concurrently within the specified duration.

Rate limit can be disabled with `"rateLimit": false`.

## Development

Commands for development:

```bash
bun install # get dependencies
bun test    # run the tests
bun check   # typecheck & lint
bun fix     # fix and format the code
```
