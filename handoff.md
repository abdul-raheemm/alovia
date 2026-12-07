# Handoff — Alovia

Read this right after `CLAUDE.md` at the start of every session; replace it at the end of every session (`CLAUDE.md` §1a). Last written: 2026-12-07.

## Goal
Build Alovia, a pregnancy research prototype: patient app + doctor app + FastAPI backend, phase by phase (`docs/ROADMAP.md`). Phases 0-5 and both redesigns are done. This session added app-like interaction polish (cards, notification bell, success feedback, rubber band, 400 ms responses) and a new README; the owner is manually testing before Phase 6 (AI drafts).

## Where things stand
- `main` = `16aaaf9`, pushed, same as `origin/main`; all commits in the owner's name, no AI attribution (verified).
- Done and committed: page cards and source cards (DEC-125), notification bell (DEC-124), success pulse/haptics and jump to the missing field (DEC-126), rubber band in both apps (DEC-127), every tested tap answered within 400 ms (DEC-128), small "Change pregnancy dates" pill, README rewrite with Authors list, flaky shell test fix (verified by tests).
- Last test runs: frontend 102 unit; eslint, tsc, prettier on source clean; both builds ok; full E2E 256 passed, 43 skipped, 1 flaky failure since fixed (shell test 30/30) (verified). Full `bash scripts/check_all.sh` with backend not run (assumed passing; no backend change).
- Vibration, rubber band, bell and cards not checked on a real phone (assumed working; tests only).
- README Authors list has a placeholder "Author Name" first, for the owner to replace (verified).
- `.claude/`, `.vscode/`, both `tsconfig.tsbuildinfo` files are untracked, not committed (verified).

## Files involved
- `frontend/apps/patient-web/src/components/LinkCards.tsx` (`PageCard`, `small` option, `SourceCard`), `NotificationBell.tsx`, `PatientShell.tsx`, `journey/JourneyBlocks.tsx`, `journey/EndedHome.tsx`, `journey/NotificationBar.tsx` (only `StatusCards` now).
- `frontend/apps/patient-web/src/app/useNotifications.ts` (optimistic dismiss/read), `pages/HomePage.tsx`, `pages/LogPage.tsx`, `pages/UrgentPage.tsx`, `components/symptoms/Advice.tsx`, both apps' `main.tsx`.
- `frontend/apps/doctor-web/src/pages/AdminPage.tsx` (busy buttons).
- `frontend/packages/ui/src/feedback.ts`, `rubberBand.ts`, `styles/base.css`, `components/Field.tsx`.
- `frontend/e2e/feedback.spec.ts`, `notifications.spec.ts`, `responsiveness.spec.ts`, `doctor-admin.spec.ts`, `shell.spec.ts`, `motion.spec.ts`, `snapshots.spec.ts-snapshots/patient-home-*`.
- `README.md`, `docs/DECISIONS.md` (DEC-124 to DEC-128), `docs/tracking/*`.

## What changed (session ending 2026-12-07)
- Commits: `3ea7cb9` cards, `4616a3a` bell, `a10bdcb` pulse/jump/rubber band, `a78975f` 400 ms, `25c3d1f` small dates pill, `7515675` README, `16aaaf9` shell test fix. First four rebased onto two README author commits from GitHub (Afifa, Raheem).
- "Change pregnancy dates" became a full card, then (owner) a small muted pill.
- The 400 ms test first timed Playwright's own click work; now it times tap to drawn frame inside the page.
- Errors logged: ERR-089 to ERR-098.

## What failed and why
- FAILED: do not retry. `npm run dev:patient -- --host`: Vite stays on `::1`. Use `npm run dev -w patient-web -- --host`.
- FAILED: do not retry. Writing Windows paths through a shell or Python snippet: the shell tool collapses `\\` (ERR-082). Use the Edit/Write tools.
- FAILED: do not retry. Running E2E while the owner's dev server uses 5173/5174 (ERR-062, ERR-084). Check the ports right before every run.
- FAILED: do not retry. Starting a second Playwright run while one is going: it stops the shared dev servers, 15 failures with `ERR_CONNECTION_REFUSED` (ERR-097).
- FAILED: do not retry. `--update-snapshots` for a small visual change: inside the 1% tolerance it keeps the old picture (ERR-096). Use `--update-snapshots=all` and open the file.
- FAILED: do not retry. Haptics in a mount effect: StrictMode vibrates twice (ERR-091). Use the event/request handler.
- FAILED: do not retry. Committing or pushing without the owner saying so in that turn: blocked by the permission check.
- FAILED: do not retry. Hand-written check loops with `set -e` in a `{ }` group (ERR-067); `/learn-taste` from the agent; backend `--host 0.0.0.0` from the agent; checking the hidden theme radio (ERR-088); reading a ref during render.

## Next step
Owner tests on a real Android phone: L0 save vibration and check mark, urgent tick/Submit pulse, rubber band at page edges (both apps), the bell sheet, the page cards and the small dates pill.

## Decisions
- DEC-124 bell, DEC-125 cards, DEC-126 feedback (no visual motion on L1, vibration only), DEC-127 rubber band (no pull-to-refresh on Android), DEC-128 400 ms (optimistic only for notifications, never for symptom results).
- Never add Claude/AI as co-author; commit only in the owner's name, with his approval (`CLAUDE.md` rule 13).
- Free LLM for Phases 6/7; only synthetic data reaches an LLM until privacy is settled.
- Open owner items: source cards for Calendar and symptom advice; tool-ui licence (`CREDITS.md`); "Earlier" notifications; Back button closing sheets; README author placeholder; past appointments length; ", 0 days"; Home card rise; haptics per week; doctor sign-off of rule-review rows; doctor-approved texts; legal placeholders.

## Check command
`bash scripts/check_all.sh` (from the repo root; ports 5173/5174 free; nothing else running Playwright; Supabase projects awake; about 15 minutes).
Pass = last line `All checks passed.` (backend 561 tests; frontend 102 unit tests, build, E2E all passed with only the by-design skips).
