# Domain docs

How skills consume this repo's domain documentation. The layout is single-context.

## Before exploring, read these

- `GLOSSARY.md` at the repo root.
- The ADRs in `docs/adr/` that touch the area.

Either may not exist yet; carry on without it. `/mattpocock-skills:grill-with-docs` creates them as terms and
decisions are settled. When the repo grows a second bounded context, rerun
`/mattpocock-skills:setup-matt-pocock-skills` to switch to a `GLOSSARY-MAP.md`.

## Use the glossary's vocabulary

When naming a domain concept (in an issue title, a proposal, a test name), use the glossary's
term and none it lists under _Avoid_. A missing term means either invented language or a real
gap; note a gap for `/mattpocock-skills:domain-modeling`.

## Flag ADR conflicts

If your output contradicts an ADR, say so rather than silently overriding it.
