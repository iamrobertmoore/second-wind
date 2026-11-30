---
inclusion: always
---
# Technology

- Language: TypeScript everywhere, `strict: true`, ES modules, Node 22.
- Workspaces: npm workspaces. Packages: `packages/rules`, `packages/registry`, `packages/mcp`; app: `apps/web`; power: `power/`.
- Rules engine (`packages/rules`): pure functions, no I/O, no network, no model calls, no dates or randomness. It must run unchanged in Node and in the browser.
- Tests: vitest for examples, fast-check for properties. Every rule has at least one property test. Test names state the property in plain English.
- MCP server (`packages/mcp`): `@modelcontextprotocol/sdk`, stdio transport. Tools: `lookup_variant`, `list_parts`, `check_fit`, `cite_manual`. Tools return the rules engine's verdict and citations unchanged; the server never decides fit itself.
- Registry (`packages/registry`): JSON files validated by a JSON Schema in the same package. Every fact carries a citation (manual, page, URL). Facts without a citation are not allowed.
- Web (`apps/web`): Next.js App Router, static where possible, deployed to Vercel. No API keys, no server-side model calls. Imports `packages/rules` and `packages/registry` directly.
- CI: GitHub Actions on push: typecheck, lint, test. The commit message of each passing build states the test count, for example "42/42 tests".
- Dependencies: add only what a task needs. Prefer the standard library.
- Manuals: never bulk-download or scrape. Store citations (URL and page) and short quotes only. Respect robots.txt; never automate past a bot check.
