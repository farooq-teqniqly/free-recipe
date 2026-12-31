# free-recipe conventions

Baseline conventions (imported below) come from farooq-teqniqly/claude-templates;
update the template first, then re-sync the copy.

@CLAUDE-baseline.md
@CLAUDE-domain-driven-design.md
@CLAUDE-domain-driven-design-js.md

## What this is

free-recipe is a JavaScript API for recipes, running as a Cloudflare Worker. The recipe domain
model is not yet defined.

## Project-specific rules

None yet.

## Agent skills

### Issue tracker

GitHub Issues, read and written through `gh api`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context. See `docs/agents/domain.md`.
