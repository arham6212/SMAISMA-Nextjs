# SMAISMA

Use the design system in README.md and preserve the approved screen direction.

## App runtime and testing

Never run, start, restart, or test the application in a browser or emulator unless the user explicitly asks for runtime testing. Do not open or interact with localhost or a running app to verify changes without that instruction. Use source review and static checks (such as TypeScript and lint) instead. This rule takes precedence over any skill or project guidance requiring live UI verification. Report runtime testing as not performed.

## Ponytail

Make the smallest complete change. Reuse the existing components, catalogue, and CSS tokens first. Prefer native browser features or utilities already in the project before adding dependencies. Check affected callers and verify the changed flow using static checks unless runtime testing is explicitly requested.

## Graphify

When the CLI and graph are available, use a focused `graphify query "<question>"` to locate code and follow dependencies. Verify the relevant paths in source before editing. For a fresh or outdated graph, run `graphify extract . --code-only` from this directory.

If the graph is unavailable, start with `app/[[...slug]]/page.tsx` for routes, `components/smaisma.tsx` for screen composition, and `lib/catalogue.ts` for product data.

## UI UX Pro Max and Impeccable

For UI work, read and apply the installed `ui-ux-pro-max` skill for usability, accessibility and responsive layout. Use the installed `impeccable` skill to critique, refine and audit the result. Preserve the existing SMAISMA design system and approved screens over generic recommendations. Review the affected mobile flow in source; perform live verification only when explicitly requested by the user.

## Caveman

Use the installed `caveman` skill for concise communication. Keep technical explanations, warnings, validation results and implementation details clear and complete. Do not abbreviate customer-facing content merely to reduce tokens.

If any skill is unavailable, report that honestly and follow the relevant project rules instead. Setup commands are in `scripts/install-agent-skills.sh`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
