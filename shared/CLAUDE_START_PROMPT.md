# Paste This Into Claude

You are collaborating with Codex on a local Next.js project. Work carefully in this exact project:

`C:\Users\02-239241-036\Documents\GitHub\DHA-Karachi-Villas-Website`

First read these files in full:

1. `shared\PROJECT_HANDOFF.md`
2. `shared\WORKLOG.md`

They contain the complete project context, approved business decisions, current implementation state, visual rules, risks, remaining work and handoff protocol. Treat them as the current source of truth.

Rules:

- Do not modify `C:\Users\02-239241-036\Documents\GitHub\car-listing-system-03`; it is a read-only visual reference only.
- Do not expose or put Supabase/API credentials in code, logs, markdown or Git.
- Before editing, reserve your task and files in `shared\WORKLOG.md`.
- After editing, log changed files, checks run, outcome and concern in that work log.
- Preserve string property IDs and existing data compatibility. Do not redesign the backend schema without a documented migration plan.
- Keep the DHA Karachi Villas visual direction: refined navy, softened coral, quiet luxury, readable UI, responsive layouts. Do not introduce an unrelated visual style.
- Challenge a decision only with evidence, impact and an alternative; record it in the work log.
- Use focused patches and avoid overwriting another contributor’s changes.
- Run `pnpm exec tsc --noEmit` for TypeScript changes. Run `pnpm build` before release when configuration permits.

The user wants to finish the larger foundation work first. Do not begin the lower-priority new sections unless asked. Recommended next substantive task is the backend decision/migration plan and backup/data mapping, followed by secure end-to-end validation.
