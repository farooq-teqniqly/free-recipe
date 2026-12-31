# GitHub Copilot repository instructions

Repository-level custom instructions for Copilot code review. Mirrors
`.pr_agent.toml`'s `[pr_reviewer].extra_instructions` -- keep the two in sync.

The list below covers baseline conventions that bot reviewers reliably misread
as defects. Add project-specific exemptions underneath it, each with the
reason and, where one exists, the issue or PR that decided it -- an
unexplained exemption is indistinguishable from a bug being waved through.

Respect these deliberate baseline conventions and do not flag them as defects:

- This is vanilla JavaScript (ES modules), not TypeScript. Types live in
  JSDoc; do not suggest migrating to TypeScript or adding .d.ts files.
- There is deliberately no UI framework and no bundler. Front-end code is plain
  ES modules loaded by the browser, and Bootstrap comes from a pinned CDN URL with
  a Subresource Integrity hash. Do not suggest React, Angular, a bundler, or
  vendoring Bootstrap.
- Injected dependencies (clients, loggers, clocks, fetch, document) are trusted and
  intentionally not validated inside the receiving module. Only exported entry
  points validate their arguments -- flag a missing guard there, never on an
  injected dependency.
- Private state uses `#private` fields, not an `_underscore` convention. Do not
  suggest renaming `#fields` to `_fields`.
- Named exports are preferred over default exports. Do not suggest switching to
  default exports.
- Tests use Vitest with explicit // Arrange, // Act, // Assert comments and
  Scenario_ExpectedResult names inside a describe block. Underscores in test
  names are deliberate; do not suggest camelCase or sentence-style names.
- Dependencies are not mocked at module level by design; they are passed in.
  Do not suggest vi.mock for modules that accept the dependency as a parameter.
