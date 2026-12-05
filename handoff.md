# Handoff — Alovia

Read this right after `CLAUDE.md` at the start of every session; replace it at the end of every session (`CLAUDE.md` §1a). Last written: 2026-12-05.

## Goal
Build Alovia, a pregnancy research prototype: patient app + doctor app + FastAPI backend, phase by phase (`docs/ROADMAP.md`). Phases 0-5, the frontend redesign and the doctor glass redesign are done; the owner is manually testing before Phase 6 (AI drafts).

## Where things stand
- `main` = `b070423`, pushed to GitHub: doctor app glass redesign (DEC-119) on top of Phases 0-5 and redesign steps 0-9 (verified).
- Glass doctor app: glass top bar (search, light/dark toggle, bell, user menu), glass stage, left icon dock + bottom dock with sliding pill (phones: bottom dock only), page scrolls; Home = Unseen alerts card, four tiles (Patients, Active pregnancies, Not linked yet, Genetic reviews waiting), Needs attention with 3 items + glass "More (n)", patient preview; word-safe table cells; centred glass sign-in (verified by tests and screenshots).
- Both Supabase projects were paused and are resumed; the full backend suite passed against the test DB (verified 2026-12-05).
- Branch `redesign/doctor-glass` exists locally only (same commit as `main`); local checkout is on `main` (verified).
- `.claude/launch.json` and `.vscode/` are untracked, not committed; owner has not said whether to delete `.claude/launch.json` (verified).
- Not looked at closely in glass: patient detail, genetic review, rule review, admin, set-password pages (they get glass cards from the shared style only) (assumed fine).
- Owner's manual testing of the glass dashboard: not started (assumed).

## Files involved
- `frontend/apps/doctor-web/src/index.css`: glass tokens and classes, table-cell wrapping, dock pill, glass button.
- `frontend/apps/doctor-web/src/components/DoctorShell.tsx`: shell, docks, theme toggle, bell, `useMe` / `useOpenInbox` (outlet context).
- `frontend/apps/doctor-web/src/components/Inbox.tsx` (`panel`, `onMore`, `PANEL_ITEMS = 3`), `PatientList.tsx`, `pages/HomePages.tsx`, `app/App.tsx` (sign-in).
- `frontend/apps/doctor-web/src/app/glass.test.ts`: contrast of glass surfaces.
- `frontend/e2e/doctor-shell.spec.ts`, `doctor-home.spec.ts`, `shell.spec.ts`, `snapshots.spec.ts-snapshots/doctor-*`.
- `docs/DECISIONS.md` (DEC-119), `docs/DESIGN_SYSTEM.md` (§3.2 glass layer, §11), `docs/FRONTEND_REDESIGN.md` (§8.1/8.2/8.5 notes), `docs/tracking/*`.

## What changed (session ending 2026-12-05)
- Doctor app restyled after the owner's 21st.dev glassy-dashboard reference (files above). A fit-to-screen layout was built and then reverted at the owner's request.
- Tests: side-bar tests replaced by dock/bell tests; forced-colours fallback test; four-tile and More-button tests; 12 doctor snapshot baselines replaced (owner approved).
- Docs: DEC-119, design system, redesign spec, ERR-083..085 + two Lessons, PROGRESS, HISTORY (session 54), CONTEXT.
- Commit `b070423` on `main`, pushed.

## What failed and why
- FAILED: do not retry. `npm run dev:patient -- --host`: npm keeps `--host`, Vite stays on `::1`. Use `npm run dev -w patient-web -- --host` (and `-w doctor-web`).
- FAILED: do not retry. Writing Windows paths through a shell or Python snippet: the shell tool collapses `\\` (ERR-082). Use the Edit/Write tools.
- FAILED: do not retry. Running E2E or screenshots while the owner's dev server uses 5173/5174: Playwright reuses it with the real `.env` (ERR-062, again ERR-084). Check the ports right before every run; otherwise use a private port (5184, `--strictPort`, `reuseExistingServer: false`).
- FAILED: do not retry. Hand-written check loops with `set -e` in a `{ }` group (ERR-067). Use `bash scripts/check_all.sh`.
- FAILED: do not retry. Invoking `/learn-taste` from the agent: only the owner can type it.
- FAILED: do not retry. Changing the backend launch to `--host 0.0.0.0` from the agent: blocked by the permission check ("Undermining Oversight"). The owner runs the backend himself for phone/LAN testing.

## Next step
Owner manually tests the glass doctor app (laptop, phone, light/dark) and reports changes; fix them, then start Phase 6 planning (free LLM options first).

## Decisions
- DEC-119: doctor glass shell; four Home tiles from existing data (replaces DEC-116's two); page scrolls; Needs attention panel shows 3 items + More.
- Never add Claude/AI as co-author; commit only in the owner's name, with his approval (`CLAUDE.md` rule 13).
- Free LLM for Phases 6/7; only synthetic data reaches an LLM until privacy is settled.
- Seed passwords stay in `backend/.env`, never in git or chat.
- Month illustrations: licence or replace before any public release (DEC-108).
- Open owner items: `docs/illustration_review.md`; doctor sign-off of 189 rule-review rows; doctor-approved texts; legal placeholders; delete `.claude/launch.json` or not.

## Check command
`bash scripts/check_all.sh` (from the repo root; ports 5173/5174 must be free; Supabase projects awake; about 15 minutes).
Pass = last line `All checks passed.` (backend 561 tests; frontend 93 unit tests, build, 238 E2E passed with 42 skipped by design).
