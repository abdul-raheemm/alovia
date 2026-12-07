# ERROR LOG — errors met while building, and lessons

Every error the agent meets (failed command, failing test, bug found, wrong assumption, tool problem) gets an entry, even if fixed in a minute. Read the **Lessons** section at the start of every session.

## Lessons (keep short; one line each; newest first)
- Style checks in E2E use `toHaveCSS` (it retries), not a one-time `evaluate(getComputedStyle)`: a re-rendered element reads as "" (ERR-098).
- Never start a second Playwright run while one is going: it shares the dev servers and stops them when it ends (ERR-097).
- One-time side effects (vibration, sound) go in event or request handlers, never in mount effects: StrictMode runs those twice (ERR-091).
- `touch-action` on SVG child elements (`<g>`, `<circle>`) is ignored by phone browsers; a draggable SVG part needs a non-passive `touchstart` listener that calls `preventDefault()` (ERR-086).
- Check ports 5173/5174 immediately before every E2E run, not once per session: the owner may start a dev server in between; while it runs, run copies of the specs against a private port (5184) instead (ERR-084).
- Backend test errors like "tenant/user ... not found" mean a paused Supabase project, not a code bug: ask the owner to resume it (ERR-083).
- Text with Windows backslashes goes into files through the Edit or Write tool, never a shell or Python snippet: the shell tool collapses double backslashes, so a path like `.venv\Scripts\activate` can gain a control character (ERR-082).
- When a text search finds a CSS block, anchor it (start of line): selectors can contain each other (ERR-080).
- Adding or changing a rule-file message means regenerating its rule-review CSV in the same change (ERR-071).
- Run checks only through `scripts/check_all.sh`; an ad-hoc loop with `set -e` in a brace group kept going after a failure here, and a narrow grep hid the warnings (ERR-067).
- `# fmt: skip` must end the line; any text after it disables it (ERR-068).
- Before showing a visual comparison, check the changed style is actually applied to visible elements (computed style or a look at the shot), not only that the screenshot was taken (ERR-064).
- Before running E2E tests, check ports 5173/5174 are free: Playwright reuses a running dev server, which carries the real .env (ERR-062).
- A test that loops over discovered items must also assert it found some, or it can pass while checking nothing (ERR-059).
- Code that parses paths or names from users must behave the same on Linux (deploy) as on Windows (dev); avoid platform-dependent classes like `PurePath` (ERR-058).
- A Recharts chart wrapped in `aria-hidden` (data given as text instead) needs `accessibilityLayer={false}`, or axe reports focusable hidden content (ERR-051).
- Times that are compared must come from one clock: write and check expiry with the database's `now()`, never the app server's (ERR-048).
- In Git Bash, never pass a Python regex with backslashes (or a long YAML/text block) through an inline heredoc; write a script or the file with the file tool (ERR-044).
- Free date inputs need a range check at the API: a local date near year 1 or 9999 overflows when converted or shifted, and one stored bad row can break every later read (ERR-042).
- Add every new third-party asset or data source to `docs/legal/CREDITS.md` in the same task that ships it (ERR-043).
- `npm install -w <app> <pkg>` failing with "reading 'location'" (ERR-030, ERR-034): run a plain `npm install` first, then the workspace install.
- A date-only value stored as local midnight must be read in the patient's time zone, never sliced from a UTC timestamp (ERR-036).
- Write multi-file or quote-heavy edits as a script file in the scratchpad and run it; a long inline heredoc chain dies on one unmatched quote (nothing runs) and is unreadable in the transcript.
- Never pipe a check into `tail`/`grep` inside an `&&` chain before a commit; run the check alone and read its exit code.
- On Windows, start frontend tools through the npm scripts (`scripts/run.mjs`), not a shell and not a lowercase `c:\` path.
- Dispose every SQLAlchemy engine you create (tests, scripts, `migrations/env.py`); run tests with `-W error::ResourceWarning`.
- Never chain a commit or push after file edits with `&&` alone: check that the edit step succeeded (git diff) before committing.
- Before the first commit of any repo, write `.gitignore` and read `git status`.

## Error rate tracker (update at the end of each phase)

| Phase | Errors logged | Caused by agent mistake | Caught by tests | Caught by owner review | Repeat of an earlier lesson |
|---|---|---|---|---|---|
| 1 | 27 (ERR-001 … ERR-027) | 24 | 13 | 1 (ERR-001, before the agent started) | 1 (ERR-027 repeats the unchecked-chain pattern of ERR-009) |

## Entry template

```
### ERR-<number> — <YYYY-MM-DD> — <short title>
Who: <person + agent>
Phase / task: <…>
What happened: <exact error message or symptom>
Cause: <root cause, not just the symptom>
Fix: <what was changed; files>
Verified by: <test/command and result>
Prevention: <what changes so it does not happen again — a test, a rule in CLAUDE.md, a lesson line>
Category: <setup / dependency / logic / spec misread / data / test / tooling / other>
```

---
### ERR-001 — 2026-11-16 — Old folders in the first commit
Who: Raheem + Claude Code
Phase / task: Phase 1 — .gitignore
What happened: the first commit, pushed to a public repo, held `ml-test/` (13 files) and `rag/` (404 files).
Cause: the repo was initialised and committed before a `.gitignore` existed.
Fix: `.gitignore` added; commit rewritten (Option B, 360ca84 → 4d29b90) and force-pushed.
Verified by: `git ls-files ml-test rag` → 0; `git rev-list --objects HEAD` → no old-folder paths.
Prevention: lesson line above.
Category: setup

### ERR-002 — 2026-11-16 — Docs assumed a Python version that is not installed
Who: Claude Code
Phase / task: Phase 1 — start-of-session checks
What happened: docs said backend 3.12 and "laptop has 3.14"; `py -0` showed only 3.15 and 3.13.
Cause: the docs were written without checking the machine.
Fix: owner chose Python 3.14 (DEC-030) and installed it.
Verified by: `py -0` → lists 3.14.10.
Prevention: run `py -0` and `node -v` before any task that needs a runtime.
Category: setup

### ERR-003 — 2026-11-16 — graphify not installed
Who: Claude Code
Phase / task: Phase 1 — start of session
What happened: `/graphify` could not run: no `graphify` command or Python module.
Cause: the skill file was present but the pip package was never installed.
Fix: owner approved; `py -3.13 -m pip install graphifyy` (0.9.111).
Verified by: `import graphify` succeeds; detect finds the docs and 0 old-folder files.
Prevention: none needed.
Category: tooling

### ERR-004 — 2026-11-16 — Said rag/archive had data folders; it has only scripts
Who: Claude Code
Phase / task: Phase 1 — start-of-session review of the old folders
What happened: the agent told the owner `rag/archive/` held data folders `international`, `medlineplus`, `nhs`; it holds only 8 `.py` scripts.
Cause: misread interleaved `ls` output — those folders belong to `clean/` and `raw/`.
Fix: corrected PROGRESS, CONTEXT, HISTORY and knowledge-base/README.
Verified by: `find rag/archive` → 8 `.py` files only.
Prevention: check a folder's contents with `find` before naming them.
Category: spec misread

### ERR-005 — 2026-11-17 — `sed -i` rewrote line endings of 3 copied scripts
Who: Claude Code
Phase / task: Phase 1 — copy the knowledge base
What happened: after a one-line `sed -i` edit, `diff` showed every line of `crawl_nhs.py`, `extract_nhs_all.py`, `flags_nhs.py` changed.
Cause: Git Bash `sed -i` writes LF line endings; the originals use CRLF.
Fix: fresh copies from `rag/`, then a byte-safe Python replace of the one line.
Verified by: `diff --strip-trailing-cr` → exactly 1 line per script; SHA-256 check of all other 401 files identical.
Prevention: edit copied files with a byte-safe method and check the diff.
Category: tooling

### ERR-006 — 2026-11-17 — Log tests could not read the app's log output
Who: Claude Code
Phase / task: Phase 1 — backend skeleton
What happened: `test_crash_returns_internal_error_without_details` and `test_request_log_line` failed (StopIteration, then "I/O operation on closed file").
Cause: the log handler keeps the `sys.stdout` object it was created with; pytest swaps `sys.stdout` between test phases, so `capsys` never saw the lines.
Fix: the two tests attach their own in-memory handler (same JSON formatter) via a `log_buffer` fixture; app code unchanged.
Verified by: `pytest` → 11 passed.
Prevention: test logging through an in-memory handler, not stdout capture. Note: three attempts were made; CLAUDE.md §5 says stop and report after two — follow it.
Category: test

### ERR-007 — 2026-11-17 — Request log showed "/health" instead of "/api/v1/health"
Who: Claude Code
Phase / task: Phase 1 — backend skeleton
What happened: `test_request_log_line` → `('GET', '/health', 200) != ('GET', '/api/v1/health', 200)`.
Cause: in FastAPI 0.163 a prefix passed to `include_router()` is not part of the matched route's path (only private telemetry code holds the full path).
Fix: routers declare `prefix=API_PREFIX` themselves (`app/api/__init__.py`); `include_router()` gets no prefix.
Verified by: test passes; live `uvicorn` log shows `"path": "/api/v1/health"`.
Prevention: every new router uses `APIRouter(prefix=API_PREFIX)`; the request-log test guards it.
Category: dependency

### ERR-008 — 2026-11-17 — Test route returned a plain dict instead of the envelope
Who: Claude Code
Phase / task: Phase 1 — auth part 1 (token check)
What happened: `test_valid_token_accepted` → `KeyError: 'data'` although the status was 200.
Cause: the test-only route returned `{"id", "email"}` directly instead of `ok(...)`, so there was no `data` key.
Fix: the test route returns `ok({...})` like real routes.
Verified by: `pytest` → 27 passed.
Prevention: every route, including test-only ones, returns through `app.common.responses.ok`.
Category: test

### ERR-009 — 2026-11-17 — Commit 09393fa pushed without its doc edits
Who: Claude Code
Phase / task: Phase 1 — recording auth part 1
What happened: `.venv_py=backend/.venv/Scripts/python.exe: No such file or directory`; the doc-edit step was skipped but the following lines (HISTORY append, commit, push) still ran, so 09393fa says DECISIONS/ENVIRONMENT/PROGRESS/CONTEXT/ERROR_LOG were updated when they were not.
Cause: an invalid shell variable name (`.venv_py`) at the start of an `&&` chain; the next commands were on new lines, so they ran regardless.
Fix: the doc edits applied in a follow-up commit and pushed.
Verified by: `git show --stat HEAD` lists the five docs; `grep DEC-031 docs/DECISIONS.md` finds the entry.
Prevention: lesson line above — verify `git diff --stat` shows every intended file before committing.
Category: tooling

### ERR-010 — 2026-11-17 — Doubled CHECK constraint names in the migration
Who: Claude Code
Phase / task: Phase 1 — Alembic + Phase 1 migration
What happened: `alembic upgrade head --sql` showed `ck_users_ck_users_role` and similar.
Cause: the metadata naming convention (`ck_%(table_name)s_%(constraint_name)s`) was applied to names already written in full.
Fix: mark full names as final with `op.f(...)`.
Verified by: offline SQL vs models → 17/17 statements identical.
Prevention: compare `--sql` output with the models before running any migration.
Category: logic

### ERR-011 — 2026-11-17 — My SQL comparison script skipped the users table
Who: Claude Code
Phase / task: Phase 1 — Alembic + Phase 1 migration
What happened: the first comparison reported "only in models: CREATE TABLE users".
Cause: the script dropped any statement starting with a `--` comment line; Alembic prints one before the first table.
Fix: strip comment lines before splitting statements.
Verified by: rerun → 17 statements in the migration, 17 in the models.
Prevention: treat check scripts as code: sanity-check their counts.
Category: tooling

### ERR-012 — 2026-11-17 — Tests slowed from 1 s to 23 s
Who: Claude Code
Phase / task: Phase 1 — Alembic + Phase 1 migration
What happened: `pytest` → 27 passed in 23.41 s after `/health` gained the db check.
Cause: every `/health` test tried to connect to the unreachable test URL; refused connections are slow on Windows.
Fix: tests use an in-memory database (`working_engine`) or an engine that fails at once (`down_engine`) from `tests/helpers.py`.
Verified by: `pytest` → about 2 s.
Prevention: tests never depend on network timeouts.
Category: test

### ERR-013 — 2026-11-17 — Unclosed database connections (ResourceWarning)
Who: Claude Code
Phase / task: Phase 1 — Alembic + Phase 1 migration
What happened: `ResourceWarning: unclosed database` (sqlite) and `psycopg.Connection ... was deleted while still open`.
Cause: engines created in a test fixture, in the `/health` database test and in `migrations/env.py` were never disposed.
Fix: dispose each engine when done (fixture teardown, try/finally).
Verified by: `pytest -W error::ResourceWarning -W error::pytest.PytestUnraisableExceptionWarning` → 39 passed.
Prevention: lesson line above.
Category: test

### ERR-014 — 2026-11-17 — mypy found tests/helpers.py twice; scalar_one() returned Any
Who: Claude Code
Phase / task: Phase 1 — Alembic + Phase 1 migration
What happened: `Source file found twice under different module names`; `Returning Any from function declared to return "UUID"`.
Cause: no explicit package base for `tests`; SQLAlchemy `scalar_one()` is untyped.
Fix: `mypy_path = "."` and `explicit_package_bases = true`; typed local variables.
Verified by: `mypy app tests migrations` → Success.
Prevention: run mypy on tests too, in every check.
Category: tooling

### ERR-015 — 2026-11-17 — Weak safety check in the migration tests (found in review)
Who: Claude Code
Phase / task: Phase 1 — Alembic + Phase 1 migration
What happened: the check compared host, user and database name; a Direct URL and a pooler URL of the same project differ in both, so the destructive tests could have run on the main project.
Cause: one Supabase project has two connection-string styles.
Fix: compare the Supabase project id (`postgres.<ref>` user or `db.<ref>.supabase.co` host); refuse unknown URLs; 3 tests for it.
Verified by: `pytest -k project_ref` → 3 passed.
Prevention: a destructive test identifies its target by the most stable id available.
Category: logic

### ERR-016 — 2026-11-17 — Alembic deprecation warning failed the test setup
Who: Claude Code
Phase / task: Phase 1 — Alembic + Phase 1 migration
What happened: `DeprecationWarning: No path_separator found in configuration` → 8 errors when warnings are errors.
Cause: `alembic.ini` lacked `path_separator`.
Fix: added `path_separator = os` (the setting Alembic recommends).
Verified by: full suite → 39 passed.
Prevention: none needed.
Category: dependency

### ERR-017 — 2026-11-17 — Savepoint closed in the wrong order in the constraint tests
Who: Claude Code
Phase / task: Phase 1 — Alembic + Phase 1 migration
What happened: `InFailedSqlTransaction ... RELEASE SAVEPOINT sa_savepoint_1` in 4 tests (the constraints themselves did reject the rows).
Cause: `with conn.begin_nested(), pytest.raises(...)` let pytest catch the error before the savepoint saw it, so it tried to release a failed savepoint.
Fix: order `with pytest.raises(...), conn.begin_nested():`.
Verified by: full suite → 39 passed, twice.
Prevention: when testing for a database error inside a savepoint, the savepoint goes innermost.
Category: test

### ERR-018 — 2026-11-17 — Refactor script's leftover check was too strict
Who: Claude Code
Phase / task: Phase 1 — `/me` + consent (moving shared test fixtures)
What happened: `AssertionError: leftover` from my one-off refactor script.
Cause: the check looked for the text `_project_ref`, which also appears inside the test name `test_project_ref_same_for_direct_and_pooler`.
Fix: check for `def _project_ref` and ` _project_ref(` instead. The script stops before writing, so no file was changed by the failed run.
Verified by: `git status` before the rerun showed only the intended files; rerun → full suite 39 passed.
Prevention: write leftover checks against definitions and calls, not bare names.
Category: tooling

### ERR-019 — 2026-11-17 — npm peer-dependency conflicts while installing the frontend toolchain
Who: Claude Code
Phase / task: Phase 1 — frontend, seed, checks
What happened: `ERESOLVE`: openapi-typescript needs TypeScript ^5; eslint-plugin-jsx-a11y supports ESLint ≤ 9; @eslint/js 10 needs ESLint 10.
Cause: newest major versions do not all fit together yet.
Fix: TypeScript 5.9.3 and ESLint 9.39.5 / @eslint/js 9 (recorded in DEC-037).
Verified by: `npm install` → added 571 packages, no conflicts.
Prevention: check `npm view <pkg> peerDependencies` before choosing majors.
Category: dependency

### ERR-020 — 2026-11-17 — Vitest: "failed to find the current suite"
Who: Claude Code
Phase / task: Phase 1 — frontend, seed, checks
What happened: every test file failed with no tests run, from the Git Bash shell.
Cause: the shell's working directory was `c:\...` while Node resolved packages under `C:\...`, so Vitest was loaded twice.
Fix: `frontend/scripts/run.mjs` starts Vitest/Playwright from the real path spelling; `npm test` and `npm run test:e2e` use it. A config-file `chdir` was tried first and did not help (Vitest loads before its config).
Verified by: `npm test` from the lowercase shell → 23 passed.
Prevention: lesson line above.
Category: tooling

### ERR-021 — 2026-11-17 — "Invalid hook call" in the consent form test
Who: Claude Code
Phase / task: Phase 1 — frontend, seed, checks
What happened: `Invalid hook call` / `Cannot read properties of null (reading 'useMemo')`.
Cause: React was resolved twice: directly and through the `packages/ui` workspace link.
Fix: `resolve.dedupe: ['react', 'react-dom']` in the Vitest config and both app Vite configs.
Verified by: `npm test` → 23 passed; both apps build and run in the E2E tests.
Prevention: keep the dedupe in every Vite config.
Category: tooling

### ERR-022 — 2026-11-17 — Landing page crashed: Button asChild with two children
Who: Claude Code
Phase / task: Phase 1 — frontend, seed, checks
What happened: E2E: `Slot failed to slot onto its children` on `/`.
Cause: the Button passed the (empty) spinner slot plus the link to Radix `Slot`, which needs exactly one child.
Fix: when `asChild` is set, only the child is passed.
Verified by: E2E landing test passes in both projects.
Prevention: E2E covers every public page.
Category: logic

### ERR-023 — 2026-11-17 — Accessibility violations on legal pages
Who: Claude Code
Phase / task: Phase 1 — frontend, seed, checks
What happened: axe: `label` (unlabelled inputs) on `/consent`; `scrollable-region-focusable` on wide tables at 375px.
Cause: Markdown task lists render as `<input type=checkbox>`; tables scroll sideways without being focusable.
Fix: task-list boxes render as ☐/☑ text; tables get `tabindex="0"` (packages/ui Markdown).
Verified by: E2E with axe → 26 passed.
Prevention: axe runs on every E2E page at 375px and 1280px.
Category: logic

### ERR-024 — 2026-11-17 — Launcher passed arguments through cmd.exe
Who: Claude Code
Phase / task: Phase 1 — frontend, seed, checks
What happened: `'about' is not recognized as an internal or external command` when a test filter contained `|`.
Cause: `spawnSync(..., { shell: true })` on Windows let cmd.exe interpret `|`.
Fix: run each tool's JS entry with `node` directly, no shell.
Verified by: `npm test` and filtered Playwright runs work.
Prevention: never use `shell: true` for tool launchers.
Category: tooling

### ERR-025 — 2026-11-17 — Contrast: white text on the dark-mode urgent colour
Who: Claude Code
Phase / task: Phase 1 — frontend, seed, checks
What happened: found in self-review: white on `#F97066` is below 4.5:1.
Cause: only `urgent on bg` was contrast-checked in DESIGN_SYSTEM §3.4.
Fix: dark mode uses `--color-bg` as text on urgent (6.52 / 6.55); added to DESIGN_SYSTEM §3.4.
Verified by: axe colour-contrast passes in the laptop-dark E2E project.
Prevention: check every new colour pair (DESIGN_SYSTEM rule).
Category: logic

### ERR-026 — 2026-11-17 — Seed script: doctor inserted before its user; seed check matched other tests' data
Who: Claude Code
Phase / task: Phase 1 — frontend, seed, checks
What happened: `ForeignKeyViolation ... fk_doctors_user_id_users`; earlier the test hit "already exists" because other tests also create "Test Patient 1".
Cause: no ORM relationships, so SQLAlchemy did not order the inserts; the "already seeded" check used a patient name that is not unique to the seed.
Fix: flush each user right after adding it; detect the seed by its own account domain `seed.alovia.test`.
Verified by: `pytest` → 78 passed.
Prevention: flush parent rows explicitly when models have no relationships.
Category: logic

### ERR-027 — 2026-11-17 — Commit dfea277 included an unformatted `.prettierrc.json`
Who: Claude Code
Phase / task: Phase 1 — frontend, seed, checks
What happened: `format:check` printed a warning, but the chain went on to commit because its output was piped into `tail`.
Cause: a pipe's exit code is the last command's (`tail`), so the failure was hidden.
Fix: formatted the file and committed the fix (cd42fe2); `check_all` runs each step separately and stops on a non-zero exit.
Verified by: `npm run format:check` → exit 0; `check_all.ps1` → All checks passed (and a probe step proves it fails with exit 1).
Prevention: lesson line above.
Category: tooling

### ERR-028 — 2026-11-17 — E2E onboarding test failed: static /home mock
Who: Claude Code
Phase / task: Phase 2 — task 3 (dates)
What happened: after saving dates the test expected the new header, but the page showed the onboarding card again (2 projects failed).
Cause: the test's `/home` mock always returned the "no dates" answer; on arriving at /home, TanStack Query refetches on mount and overwrote the fresh data the save had put in the cache. The app is correct — a real backend returns the saved dates.
Fix: the mock now answers like the real backend (returns the active home after the save succeeded).
Verified by: `npm run test:e2e` → 36 passed.
Prevention: route mocks that model state changes must change state like the backend would.
Category: test

### ERR-029 — 2026-11-17 — Two shell commands failed to parse (unexpected EOF)
Who: Claude Code
Phase / task: Phase 2 — tasks 1-3
What happened: two long inline heredoc chains failed with `unexpected EOF while looking for matching quote`; nothing in them ran (verified with git status both times).
Cause: multi-file edits with nested quotes written as one giant shell command.
Fix: redone as script files in the scratchpad, run with one short command.
Verified by: the reruns applied cleanly; `git diff --stat` matched the intended files.
Prevention: lesson line above.
Category: tooling

### ERR-030 — 2026-11-17 — npm workspace install crashed ("reading 'location'")
Who: Claude Code
Phase / task: Phase 2 — task 5 (installing motion)
What happened: `npm install -w patient-web motion` failed with `Cannot read properties of null (reading 'location')`.
Cause: a stale npm workspace tree state (known npm arborist glitch).
Fix: a plain `npm install` repaired the tree; the motion install then succeeded.
Verified by: `motion 14.14.0` resolves; full E2E suite passes.
Prevention: when a workspace install crashes inside npm itself, repair with a plain install before retrying.
Category: tooling

### ERR-031 — 2026-11-17 — Edit script failed mid-run, leaving a half-edited test file
Who: Claude Code
Phase / task: Phase 2 — task 5 (content tests)
What happened: a multi-substitution script asserted on its third pattern after already writing two files.
Cause: each substitution wrote immediately instead of checking every pattern first (and the pattern had drifted from the file).
Fix: finished the edit with the Edit tool; the later record scripts now assert all patterns before writing anything.
Verified by: `ruff`/`mypy`/`pytest` green afterwards.
Prevention: edit scripts verify every match first, write second (repeat of the ERR-029 lesson class).
Category: tooling

### ERR-032 — 2026-11-17 — Four E2E failures from ambiguous locators
Who: Claude Code
Phase / task: Phase 2 — task 5 (E2E)
What happened: strict-mode violations: the current month's drawing appears twice (baby card + strip) and two role=status elements exist (notice + prototype banner).
Cause: the new blocks made previously unique selectors ambiguous.
Fix: count-based and filtered selectors.
Verified by: `npm run test:e2e` → 42 passed.
Prevention: none needed — strict mode caught exactly what it should.
Category: test

### ERR-033 — 2026-11-17 — Read used the scratchpad path for a file saved under $TEMP
Who: Claude Code
Phase / task: Phase 2 — task 4 (WHO table image)
What happened: the first Read of the downloaded Table 11 image failed ("File does not exist").
Cause: the shell's $TEMP is C:\Users\Engineer\AppData\Local\Temp, not the session scratchpad; the download went to $TEMP\who-s1.
Fix: read the real path after checking `echo $TEMP`.
Verified by: the image opened and the table was transcribed.
Prevention: print the resolved path once before reading downloaded files.
Category: tooling

### ERR-034 — 2026-11-17 — `npm install -w patient-web react-day-picker` failed again with "reading 'location'"
Who: Claude Code
Phase / task: Phase 2 — task 6
What happened: same npm error as ERR-030; nothing was installed.
Cause: npm's workspace install trips on the lockfile tree state (as in ERR-030).
Fix: plain `npm install` first, then the workspace install — worked; `react-day-picker` 9.14.0 pinned.
Verified by: package.json shows the exact version; typecheck and tests pass.
Prevention: second occurrence → Lesson added (always repair with `npm install` first).
Category: tooling

### ERR-035 — 2026-11-17 — Inline heredoc with quotes died again (nothing ran)
Who: Claude Code
Phase / task: Phase 2 — task 6 (service edits)
What happened: a long inline Python heredoc failed with "unexpected EOF while looking for matching `''"; no file was changed.
Cause: the existing Lesson (scratchpad script files for quote-heavy edits) was not followed.
Fix: the same edits written to a scratchpad script that asserts every pattern before writing; applied cleanly.
Verified by: "service ok"; ruff, mypy and tests pass.
Prevention: follow the existing Lesson; no new rule needed.
Category: tooling

### ERR-036 — 2026-11-17 — Date-only appointments would show the previous day on the home card (latent, task 5)
Who: Claude Code
Phase / task: Phase 2 — task 6 (found while reading task 5 code)
What happened: a date-only appointment is stored at local (Asia/Kolkata) midnight; the database returns UTC, and the home card took the day from the first 10 characters of that UTC value — the previous day. No user saw it: no appointment could be created before task 6.
Cause: the API sent the raw UTC moment and the app derived the day from it; the task 5 test stored UTC midnight, which hid the bug.
Fix: the API now sends `date` and `time` already converted to the config timezone; the app shows them as they are. The test now stores local midnight and asserts the day.
Verified by: `test_next_appointment_picks_the_soonest_upcoming` (fails on the old code: no `date` field, and the UTC day would be wrong) and the calendar local-day test pass.
Prevention: Lesson added.
Category: bug

### ERR-037 — 2026-11-17 — E2E: accessibility and test-locator failures on the new calendar screens
Who: Claude Code
Phase / task: Phase 2 — task 6
What happened: (1) axe `label-content-name-mismatch` on the home week strip (aria-label "17 November 2026" did not contain the visible "Tue 17") and on react-day-picker's own day labels ("November 1st" does not contain "1"); (2) axe `color-contrast` on today's day in dark mode; (3) a week-strip test counted 8 links instead of 7.
Cause: (1) labels that replaced the visible text instead of extending it (WCAG 2.5.3); (2) the library stylesheet loads after ours, so its blue accent overrode our token rule of equal specificity; (3) the locator also matched the "Open the calendar" link.
Fix: (1) week strip keeps its visible text and adds screen-reader-only words; calendar days use our own label that starts with the day number ("17 November 2026, Tuesday, today, selected, milestone"); (2) the token rule now targets `.rdp-root.alovia-calendar`; (3) count links inside the list only.
Verified by: `e2e/calendar.spec.ts` and `e2e/journey-home.spec.ts` pass on phone-light and laptop-dark with no axe violations.
Prevention: the axe check on every new screen caught all three; keep it.
Category: accessibility / test

### ERR-038 — 2026-11-17 — Unused import after the week-strip fix; first check_all run failed on lint
Who: Claude Code
Phase / task: Phase 2 — task 6
What happened: `scripts/check_all.sh` stopped at ESLint: `formatDay` unused in JourneyBlocks.tsx. The background-task notice said "exit 0" because that was the exit code of the logging wrapper, not of the checks; the log itself showed exit 1.
Cause: the ERR-037 fix removed the last use of `formatDay`; lint was not re-run after that edit.
Fix: import removed; check_all re-run in the foreground → exit 0.
Verified by: `bash scripts/check_all.sh` → "All checks passed.", exit code 0.
Prevention: existing Lesson (read the check's own exit code); re-run lint after every follow-up fix.
Category: tooling

### ERR-039 — 2026-11-17 — E2E: doctor-notes list locator matched the nav bar too
Who: Claude Code
Phase / task: Phase 2 — task 7
What happened: `getByRole('listitem')` found 8 items instead of 2.
Cause: the 6 main-navigation items are list items as well.
Fix: scope to the page: `getByRole('main').getByRole('listitem')`.
Verified by: `e2e/notifications.spec.ts` 8 passed.
Prevention: scope list locators to `main` or a named region (same kind as ERR-037 (3)).
Category: test

### ERR-040 — 2026-11-17 — Older navigation E2E test failed once Doctor notes became a real page
Who: Claude Code
Phase / task: Phase 2 — task 7
What happened: "navigation shows the six items (DEC-040)" timed out waiting for the "Doctor notes" heading.
Cause: the page now calls `GET /patient/doctor-notes`, which that test did not mock, so it ended in the error state (the placeholder needed no data).
Fix: `signInAsPatient` now also answers `notifications` and `doctor-notes` with empty lists (tests that need data route them again); the test's assertions are unchanged.
Verified by: `bash scripts/check_all.sh` → exit 0 (Playwright 58 passed).
Prevention: when a placeholder page becomes real, add its baseline mock to the shared sign-in helper in the same change.
Category: test

### ERR-041 — 2026-11-17 — Doctor consent E2E failed on the phone project only
Who: Claude Code
Phase / task: Phase 2 — task 0
What happened: after Continue, the check for the "Main" navigation found no element at 375px.
Cause: on phones the doctor shell keeps its navigation inside a closed menu, so the side nav is hidden and not in the accessibility tree; the test, not the app, was wrong.
Fix: check the Home page heading instead, which shows on both sizes.
Verified by: `e2e/doctor.spec.ts` 8 passed (phone-light + laptop-dark).
Prevention: in responsive layouts assert on page content, not on navigation that changes per screen size.
Category: test

### ERR-042 — 2026-11-17 — Appointment dates near year 1 or 9999 could break her appointments (found in the phase review)
Who: Claude Code
Phase / task: Phase 2 — task 9 review (code from task 6)
What happened: `POST /patient/appointments` accepted any date. 0001-01-01 at local midnight (Asia/Kolkata) is before year 1 in UTC, and Python cannot read such a stored value back, so her list, calendar and home would fail afterwards; `GET /calendar?to=9999-12-31` overflowed on `end + 1 day` (500).
Cause: no range check on free dates; the date rules D1-D3 only cover pregnancy dates.
Fix: appointment `date` and calendar `from`/`to` must be within 1900-01-01 .. 2999-12-31 (400 otherwise).
Verified by: new cases in `test_appointment_input_is_validated` and `test_calendar_rejects_a_reversed_range`; reproduced the overflow in Python first.
Prevention: Lesson added.
Category: bug

### ERR-043 — 2026-11-17 — CREDITS.md not updated when icons, placeholder drawings and content sources shipped
Who: Claude Code
Phase / task: Phase 2 — task 9 review (assets from tasks 4-5)
What happened: CREDITS.md says every asset is listed before use; the 7 Fluent icon files, the placeholder month drawings and the WHO / OWH / NHS / MedlinePlus sources were recorded elsewhere (content files, HISTORY) but not here.
Cause: the credits file was not on the task 4/5 checklist.
Fix: CREDITS.md now lists the icon files, the placeholder drawings (own script, no third-party asset, replace before release) and the four content sources with licences.
Verified by: file paths checked on disk; check_all green (the About page renders CREDITS).
Prevention: Lesson added.
Category: process

### ERR-044 — 2026-11-18 — Inline heredocs failed three times (regex escapes, long YAML)
Who: Claude Code
Phase / task: Phase 3 — task 1 (sources and rule files)
What happened: (1) two inline Python heredocs with regex backslashes failed with "missing ), unterminated subpattern"; (2) a long heredoc writing four YAML files failed with "unexpected EOF while looking for matching `''". Nothing was written in any case.
Cause: Git Bash mangles some backslash and quote sequences in long inline commands; the existing Lesson (scratchpad scripts) was not followed for these smaller-looking steps.
Fix: the same code as scratchpad scripts and the YAML files written with the file tool.
Verified by: the extractions ran; the rule files load and 24 rule-file tests pass.
Prevention: Lesson tightened (any regex with backslashes or any long text block → script or file tool).
Category: tooling

### ERR-045 — 2026-11-18 — A check-in's entries came back in random order
Who: Claude Code
Phase / task: Phase 3 — task 4 (found by check_all; code from task 3)
What happened: `test_details_notes_history_and_charts` failed in one full run: the history returned the `other` entry before the nausea entry.
Cause: all entries of a check-in are inserted in one transaction, so they share `created_at`; the tie-break on the random UUID made the order arbitrary. The test had passed by chance before.
Fix: `list_checkins` returns each check-in's entries in form order (warning signs, then everyday symptoms, as in the rule files).
Verified by: the test passed three runs in a row, then check_all exit 0.
Prevention: never rely on `created_at` to order rows written in the same transaction.
Category: bug

### ERR-046 — 2026-11-19 — check_all failed on four database tests: host could not be resolved
Who: Claude Code
Phase / task: Phase 3 — task 5 checks
What happened: one full check run took 8 h 11 min and 4 integration tests (Phase 2 audit and calendar tests) failed with `failed to resolve host 'aws-0-ap-south-1.pooler.supabase.com'`.
Cause: the network/DNS was unavailable during the run (the machine was asleep or offline); not a code change — the failing tests touch none of the task 5 code.
Fix: confirmed the host resolves again, re-ran check_all → exit 0 (334/44/82).
Verified by: the re-run.
Prevention: a database test that fails with a DNS/connection error is re-run after checking the network before looking for a code cause.
Category: environment

### ERR-047 — 2026-11-19 — Inline heredoc writing three test files failed
Who: Claude Code
Phase / task: Phase 5 — task 1 (tests)
What happened: one Bash command appending test helpers and writing two test files through heredocs failed with "unexpected EOF while looking for matching `''"; nothing was written.
Cause: the existing Lesson (ERR-044: long text blocks → file tool) was not followed.
Fix: the same content written with the file tool.
Verified by: the files exist; 491 tests passed.
Prevention: follow the existing Lesson; no new rule needed.
Category: tooling

### ERR-048 — 2026-11-19 — A replaced invite link still checked as valid
Who: Claude Code
Phase / task: Phase 5 — task 2 (found by the new test)
What happened: `test_invite_link_replaces_the_unused_one` failed: after a second link, the first code still checked valid.
Cause: the cancel step set `expires_at` to the app server's clock, while the check compares with the database's `now()`; the two clocks differ by a few seconds, so the old code stayed valid briefly.
Fix: invite create, cancel and link all use database time (`func.now()`).
Verified by: the invite and doctor tests passed (24).
Prevention: Lesson added (compare times on one clock: the database's).
Category: bug

### ERR-049 — 2026-11-19 — `ruff format .` reformatted the owner's notebooks
Who: Claude Code
Phase / task: Phase 5 — decision A
What happened: after moving the notebooks into `backend/`, `ruff format .` rewrote their code cells and `ruff check` reported 35 style errors in them.
Cause: ruff lints and formats `.ipynb` files inside the project by default.
Fix: notebooks restored from the untouched copies, the save cells added again; `extend-exclude = ["ml_training"]` in `pyproject.toml`.
Verified by: ruff clean; notebooks differ from the originals only by the added cell.
Prevention: third-party or owner files placed in the repo are excluded from formatters in the same step.
Category: tooling

### ERR-050 — 2026-11-19 — Prediction route returned 500: deprecated `Result.tuples()`
Who: Claude Code
Phase / task: Phase 5 — task 3 (found by the new tests)
What happened: 9 of 15 new prediction tests failed; the route raised `SADeprecationWarning: The Result.tuples() method is deprecated` (warnings are errors in tests).
Cause: `.tuples()` written from memory; SQLAlchemy 2.1 deprecated it (rows unpack directly).
Fix: unpack the rows in a dict comprehension.
Verified by: 15 passed.
Prevention: tests run with warnings as errors, which caught it; no new rule.
Category: bug

### ERR-051 — 2026-11-19 — axe `aria-hidden-focus` on the doctor charts
Who: Claude Code
Phase / task: Phase 5 — task 3 (E2E)
What happened: the result and trend charts failed axe: focusable elements inside `aria-hidden` wrappers.
Cause: Recharts 3 adds a keyboard accessibility layer (focusable SVG) by default; the charts are hidden from screen readers because a text list/table carries the same data.
Fix: `accessibilityLayer={false}` on both charts.
Verified by: 6 E2E runs passed with axe.
Prevention: Lesson added.
Category: accessibility

### ERR-052 — 2026-11-19 — `npm install -w doctor-web` failed with "reading 'location'" (third time)
Who: Claude Code
Phase / task: Phase 5 — task 3 (Recharts in the doctor app)
What happened: the workspace install failed as in ERR-030 and ERR-034.
Cause: same npm workspace bug; the existing Lesson was not applied first.
Fix: plain `npm install`, then the workspace install.
Verified by: install succeeded; lockfile +2 lines.
Prevention: existing Lesson.
Category: tooling

### ERR-053 — 2026-11-19 — Inline heredoc with apostrophes failed again
Who: Claude Code
Phase / task: Phase 5 — task 4 (journey edits)
What happened: a Bash heredoc holding Python with "can't" strings failed ("unexpected EOF"); nothing was written.
Cause: the ERR-044 Lesson was not applied to a long edit.
Fix: the edit as a scratchpad script.
Verified by: the script ran; tests pass.
Prevention: existing Lesson.
Category: tooling

### ERR-054 — 2026-11-19 — E2E label lookup matched two fields
Who: Claude Code
Phase / task: Phase 5 — task 4 (E2E)
What happened: `getByLabel('Due date')` also matched the radio "Clinician-confirmed due date" (strict-mode violation).
Cause: Playwright label matching is a substring match by default.
Fix: `{ exact: true }`.
Verified by: 6 passed.
Prevention: use exact label matches where a label is part of another label.
Category: test

### ERR-055 — 2026-11-19 — check_all lint failed on an E2E file the agent had not linted
Who: Claude Code
Phase / task: Phase 5 — task 4 checks
What happened: `npm run lint` failed: a non-null assertion (`!`) in `e2e/doctor-care.spec.ts`.
Cause: during the task the agent linted `apps` and `packages` only, not `e2e`.
Fix: `notes.map(...)` instead of `notes[0]!`; all frontend checks re-run → exit 0 (63 unit, 114 E2E).
Verified by: the re-run.
Prevention: lint with `npx eslint .` (whole frontend), as check_all does.
Category: tooling

### ERR-056 — 2026-11-19 — Storage client left an HTTP error response open
Who: Claude Code
Phase / task: Phase 5 — task 5 (found by the storage unit test)
What happened: `ResourceWarning: Implicitly cleaning up <HTTPError 400>` (warnings are errors in tests).
Cause: `urllib`'s `HTTPError` keeps the response open; the client raised a new error without closing it.
Fix: `exc.close()` before raising the 503.
Verified by: 3 storage tests pass with warnings as errors.
Prevention: close `HTTPError` whenever it is caught.
Category: bug

### ERR-057 — 2026-11-20 — A refused start left a database connection open
Who: Claude Code
Phase / task: Phase 5 — task 6 (full check run)
What happened: `test_logged_today_and_weekly_summary` failed with `ResourceWarning: psycopg.Connection ... deleted while still open`, unrelated to its own code.
Cause: `create_app` with `require_signoff` on opened a pooled connection for the check and raised without disposing the engine; garbage collection closed it later, inside another test.
Fix: dispose the engine before re-raising.
Verified by: the rule review and symptom suites pass with ResourceWarning as an error; full check re-run.
Prevention: any start-up step that touches the database cleans up on failure.
Category: bug

### ERR-058 — 2026-11-20 — Upload names would keep Windows folder paths on a Linux server
Who: Claude Code
Phase / task: Phase 5 — task 6 debugging review (code from task 5)
What happened: review found `PurePath(filename).name` only strips folders for the server's own system; on Linux (Render, Phase 9) `C:\fake\scan.pdf` would be stored whole. The test passed only because tests run on Windows.
Cause: platform-dependent path class.
Fix: `PureWindowsPath`, which splits on both separators everywhere; test with a Windows and a POSIX path.
Verified by: records tests pass.
Prevention: Lesson added.
Category: bug

### ERR-059 — 2026-11-20 — Access matrix first found no routes
Who: Claude Code
Phase / task: Phase 5 — task 7
What happened: the route collector (`isinstance(r, APIRoute)` over `app.routes`) returned an empty list; the per-route loops checked nothing and the guard's count assertion failed.
Cause: in FastAPI 0.163 included routers are not exposed as `APIRoute` objects on `app.routes`.
Fix: read the routes from `app.openapi()['paths']` (41 doctor/admin routes).
Verified by: 4 matrix tests pass; the count guard stays.
Prevention: Lesson added.
Category: test

### ERR-060 — 2026-11-20 — Invite link opened by a signed-in patient skipped sign-up
Who: owner (found in manual testing) + Claude Code
Phase / task: Phase 5 — task 7 checklist (code from Phase 1)
What happened: opening a new patient's invite link in a browser where an older test patient was signed in went straight to that patient's home; no sign-up, no consent; the doctor's notes and dates (for the new record) seemed not to arrive.
Cause: `JoinPage` redirected every signed-in session to /home (meant for the return from the confirmation email) and stored the invite code even for a linked patient.
Fix: a linked patient sees who is signed in and a Sign out button; the code is stored only when nobody is signed in; an unlinked session (confirmation return) still continues to the gate.
Verified by: new E2E test; full check run.
Prevention: test sign-in pages with an existing session as well as without.
Category: bug

### ERR-061 — 2026-11-20 — make_doctor.py crashed on an email already in use
Who: owner (found in manual testing) + Claude Code
Phase / task: Phase 5 — task 7
What happened: `UniqueViolation ... uq_users_email` traceback.
Cause: the script checked the user id but not whether the email belonged to another account.
Fix: check the email first and refuse with the existing account's role and id.
Verified by: new test (3 make_doctor tests pass).
Prevention: scripts check every unique field they write before writing.
Category: bug

### ERR-062 — 2026-11-20 — E2E run used the owner's running dev servers
Who: Claude Code
Phase / task: Phase 5 — task 7 (verifying ERR-060)
What happened: the new join-page E2E failed and even `/home` lost the fake session.
Cause: the owner's `npm run dev` servers held ports 5173/5174; Playwright (`reuseExistingServer`) reused them, and they run with the real Supabase settings, so the test session key did not match.
Fix: waited until the ports were free, then ran the full check.
Verified by: port check (no listeners) and the full run.
Prevention: Lesson added.
Category: environment

### ERR-063 — 2026-11-21 — Temporary Playwright spec used `__dirname`
Who: Claude Code
Phase / task: Redesign step 1 (font comparison screenshots)
What happened: "ReferenceError: __dirname is not defined".
Cause: the E2E specs run as ES modules, where `__dirname` does not exist.
Fix: used `process.cwd()` (Playwright runs from `frontend/`).
Verified by: the 4 screenshots were taken.
Prevention: none needed (temporary file, deleted).
Category: tool

### ERR-064 — 2026-11-21 — First font comparison did not show the display font
Who: Claude Code
Phase / task: Redesign step 1
What happened: the "Fraunces + Figtree" screenshots showed sans headings only.
Cause: the display font was set on `h1` only, and Home's only `h1` is screen-reader only; the visible headline is an `h2`. Assumed it worked because the run passed.
Fix: caught by looking at the shots before sending; re-rendered with the display font on visible headings; the final wiring was checked with computed styles.
Verified by: computed `font-family` (week headline Fraunces, urgent heading Figtree) and the screenshots.
Prevention: Lesson added.
Category: wrong assumption

### ERR-065 — 2026-11-21 — Prettier failed after a scripted edit
Who: Claude Code
Phase / task: Redesign step 1
What happened: `format:check` warned on `Advice.tsx`.
Cause: adding `'font-sans'` made a `cn(...)` call longer than the line limit.
Fix: `npx prettier --write` on the file; frontend checks re-run.
Verified by: format, lint, types, unit, build, E2E all passed.
Prevention: run Prettier on files changed by scripts before the full check.
Category: tooling

### ERR-066 — 2026-11-21 — 21st.dev MCP server never appeared
Who: Claude Code
Phase / task: Redesign toolkit setup
What happened: the owner set `API_KEY_21ST`, but `/mcp` did not list 21st and no log existed.
Cause: the plugin's `.mcp.json` had a `url` but no `"type": "http"`, so Claude Code dropped the entry silently.
Fix: added `"type": "http"` to `~/.claude/plugins/cache/21st-dev/21st/1.0.1/.mcp.json` (backup `.mcp.json.bak`); key still read from the environment variable.
Verified by: `claude mcp list` → `plugin:21st:21st ... ✔ Connected`.
Prevention: a plugin update replaces the file; re-add the line if 21st disappears again.
Category: environment

### ERR-067 — 2026-11-21 — Step 1 reported "format passed" but it had failed
Who: Claude Code
Phase / task: Redesign step 1 (found in step 2)
What happened: the step 1 commit `d1ea861` contained 3 files (`GeneticForm.tsx`, `GeneticResult.tsx`, `LogPage.tsx`) whose new `font-sans` headings were longer than Prettier's line limit, while the report said format passed.
Cause: the frontend checks were run with a hand-written loop `{ set -e; for ...; done; }`; in this shell it did not stop at the failing `format:check` (reproduced: `{ set -e; false; echo after; }` prints "after", exit 0), and the result grep did not include `warn`.
Fix: files reformatted (in the step 2 commit); full `scripts/check_all.sh` run, which stops and reports correctly.
Verified by: `check_all.sh` exit 0 with "frontend: format" clean.
Prevention: Lesson added; only `check_all.sh` is used for the check results reported to the owner.
Category: tooling / wrong claim

### ERR-068 — 2026-11-21 — Backend format failed after editing two tests
Who: Claude Code
Phase / task: Redesign step 2
What happened: `ruff format --check`: 2 files would be reformatted.
Cause: "(DEC-112)" was appended after `# fmt: skip`, which turns the directive off.
Fix: note moved to its own comment line above the assert.
Verified by: `ruff format --check` 124 files formatted; full check exit 0.
Prevention: Lesson added.
Category: tooling

### ERR-069 — 2026-11-21 — Nav label did not fit at 375 px
Who: Claude Code
Phase / task: Redesign step 2
What happened: the new shell test found the "Appointments" label cut off in the bottom bar.
Cause: five equal tabs are 75 px wide; the label needs 90 px at 14 px (77 px even at 12 px). Flagged as a risk in the plan.
Fix: owner chose the bar label "Visits" (config); the page title stays "Appointments".
Verified by: the shell test (no label cut, labels on one line) on phone-light.
Prevention: the test stays.
Category: design

### ERR-070 — 2026-11-21 — Chip inputs could not be clicked by Playwright
Who: Claude Code
Phase / task: Redesign step 3
What happened: `check()` on the chip checkboxes timed out: "label intercepts pointer events".
Cause: the real inputs were `sr-only` (1 px, clipped) inside the chip label, so the label sat on top.
Fix: the input now covers the whole chip invisibly (`absolute inset-0 opacity-0`), so it is the element tapped; screen readers unchanged.
Verified by: symptom and log-sheet E2E pass with axe.
Prevention: none needed beyond the pattern recorded in DESIGN_SYSTEM §9 (chips).
Category: bug (found by tests)

### ERR-071 — 2026-11-21 — Rule-review count test failed after adding a message
Who: Claude Code
Phase / task: Redesign step 3
What happened: `test_rule_review.py` expected 50 symptom rows, got 51.
Cause: `msg_not_saved` is a new message, so it is a new row for doctor sign-off; the CSV review sheet had not been regenerated.
Fix: ran `scripts/export_symptom_rule_review.py` (51 rows) and updated the expected count with the reason.
Verified by: the test and the full check.
Prevention: when adding a message key, regenerate the rule-review sheet in the same change.
Category: missed step

### ERR-072 — 2026-11-21 — Clean-up script removed imports still in use
Who: Claude Code
Phase / task: Redesign step 4
What happened: after replacing BabyCard, `illustrationAlt` / `illustrationSrc` were dropped from the imports of `JourneyBlocks.tsx` although the month cards use them.
Cause: the script counted the name with a trailing comma, which only the import line has, so it judged the names unused.
Fix: imports restored before any check ran; types and lint confirmed.
Verified by: typecheck and lint clean.
Prevention: let lint/typecheck find unused imports instead of hand-written text checks.
Category: tooling

### ERR-073 — 2026-11-21 — Home rows 1-6 did not fit the first screen
Who: Claude Code
Phase / task: Redesign step 4
What happened: the new first-screen test found the size line ending at 662 px, below the bottom bar (602 px) at 375×667.
Cause: ring 343 px wide (full width) and the dates link inside the headline.
Fix: ring max 300 px on phones (340 on laptops), dates link moved below the size line, tighter gaps.
Verified by: `home-ring.spec.ts` first-screen test.
Prevention: the test stays; longer approved texts will be caught by it.
Category: design (found by tests)

### ERR-074 — 2026-11-22 — Calendar rows showed through the pinned header
Who: Claude Code
Phase / task: Redesign step 5
What happened: on the phone a "W22" label was visible between the pinned weekday row and the sticky month name.
Cause: the weekday row is 25 px tall but the month name stuck at 28 px, leaving a 3 px gap. A first guess (the library's 0.75 opacity layer) did not fix it; measuring with `elementFromPoint` found the real cause.
Fix: month name sticks at 25 px; the week number also drawn at full opacity.
Verified by: screenshot at the same scroll position; full check.
Prevention: measure positions before changing styles on a guess.
Category: design

### ERR-075 — 2026-11-22 — setState inside effects (new React lint rule)
Who: Claude Code
Phase / task: Redesign step 6a
What happened: `react-hooks/set-state-in-effect` failed twice (closing the phone menu on route change; syncing the search with `?q=`).
Cause: state was copied from props/route in `useEffect`.
Fix: the menu closes from the link's own click; the search follows `?q=` by adjusting state during render (React's documented pattern).
Verified by: lint clean; doctor E2E.
Prevention: derive or adjust state in render instead of effects.
Category: code

### ERR-076 — 2026-11-22 — Doctor top bar overflowed a 375 px phone
Who: Claude Code
Phase / task: Redesign step 6a
What happened: the new phone test found a 385 px page width; the search box had shrunk to 0 px.
Cause: the 253 px theme switch plus the menu and account buttons did not fit.
Fix: on phones the theme switch sits inside the user menu.
Verified by: `doctor-shell.spec.ts` (no sideways scroll), screenshots.
Prevention: the test stays.
Category: design (found by tests)

### ERR-077 — 2026-11-22 — Lint: module variable changed during render
Who: Claude Code
Phase / task: Redesign step 7
What happened: `react-hooks/globals` failed on the once-per-load Home entrance flag.
Cause: the flag was set while rendering.
Fix: read it once in a `useState` initializer, set it in an effect.
Verified by: lint clean; `motion.spec.ts`.
Prevention: never write outside variables during render.
Category: code

### ERR-078 — 2026-11-22 — Sheet layout test measured mid-animation
Who: Claude Code
Phase / task: Redesign step 7
What happened: the Log sheet's size and position were checked while it was still sliding in.
Cause: the new 300 ms slide-in.
Fix: the test waits for the sheet's animations to finish before measuring.
Verified by: the spec passed 3× on both projects.
Prevention: tests that measure an animated element wait for `getAnimations()` to finish.
Category: test

### ERR-079 — 2026-11-22 — Very long words widened the page on phones
Who: Claude Code
Phase / task: Redesign step 8 (harden)
What happened: with a 70-character unbroken name, doctor Home / list / patient page and patient Home measured 601-911 px wide at 375 px.
Cause: long words cannot wrap by default and flex items will not shrink below their longest word.
Fix: `overflow-wrap: anywhere` on the root (breaks only when a word cannot fit).
Verified by: `e2e/worst-case.spec.ts` (all five screens 375 px).
Prevention: the spec stays.
Category: design (found by worst-case data)

### ERR-080 — 2026-11-22 — Contrast test read the wrong dark block
Who: Claude Code
Phase / task: Redesign step 9
What happened: the new contrast test reported dark urgent at 2.76:1 (the design system says 6.52:1).
Cause: the test searched for `[data-theme='dark'] {`, which also matches the end of `[data-app='patient'][data-theme='dark'] {`, so the general dark block (status colours) was never read. A test bug; the app's colours were right.
Fix: blocks are matched at the start of a line.
Verified by: 7/7 contrast checks pass; one recorded ratio (13.98) reproduced.
Prevention: compare a test's first result with a known value before trusting a failure.
Category: test

### ERR-081 — 2026-11-22 — Full suite timeouts after adding the step 9 tests
Who: Claude Code
Phase / task: Redesign step 9
What happened: 4 E2E tests failed in the full run (230 passed): two phone calendar tests, a haptics test and a responsive test, all timeouts.
Cause: more projects in parallel; the phone calendar test (10 months of cells, two axe scans) needed 27 s of its 30 s alone.
Fix: Playwright `timeout` 60 s and `expect.timeout` 10 s; no assertion changed.
Verified by: full `check_all.sh` exit 0 (234 passed).
Prevention: watch per-test durations when adding heavy checks.
Category: test / environment

### ERR-082 — 2026-11-22 — A Windows path in a doc was written with a control character
Who: Claude Code
Phase / task: Docs (ENVIRONMENT.md §3c, phone testing)
What happened: the backend start step read ".venv\Scripts<BEL>ctivate" (an invisible bell character instead of "\a").
Cause: the text was written by a Python snippet run through the shell tool, which collapses a double backslash to one; Python then read "\a" as the bell character. The same thing defeated sed and perl fixes, which also read "\a" in their replacement text.
Fix: replaced the character with perl, building the backslash with chr(92); checked no control characters are left in the file.
Verified by: `grep -c $'\x07' docs/ENVIRONMENT.md` = 0; the line reads `.venv\Scripts\activate`.
Prevention: Lesson added.
Category: tooling

### ERR-083 — 2026-12-05 — Backend tests failed: both Supabase projects paused
Who: Claude Code
Phase / task: Doctor glass redesign (DEC-119), full check
What happened: `check_all.sh` stopped at backend tests with 207 errors, "tenant/user postgres.<project-ref> not found".
Cause: the main and alovia-test Supabase projects had been paused for inactivity, so the pooler did not know the project. No code fault.
Fix: owner resumed the projects; health check showed `db: ok`.
Verified by: the full `check_all.sh` run for the session commit.
Prevention: Lesson added.
Category: environment

### ERR-084 — 2026-12-05 — E2E and screenshot runs reused the owner's dev server again
Who: Claude Code
Phase / task: Doctor glass redesign (DEC-119)
What happened: twice Playwright reused the owner's doctor dev server on 5174 (bound 0.0.0.0, real .env): once for screenshots (only the sign-in page loaded) and once for the doctor E2E run (most tests failed or ran 8.5 minutes). API calls were mocked; unmocked ones would have reached the owner's backend with a fake sign-in.
Cause: the owner started the server after my port check; ERR-062's check was done once, not right before each run.
Fix: results discarded; screenshots and spec copies run on a private port (5184, `--strictPort`, `reuseExistingServer: false`); the official run waited until 5174 was free.
Verified by: doctor specs passed on 5184 (59); full `check_all.sh` run with the ports free.
Prevention: Lesson added (check right before every run).
Category: environment / test

### ERR-085 — 2026-12-05 — Two doctor E2E failures while building the glass shell
Who: Claude Code
Phase / task: Doctor glass redesign (DEC-119)
What happened: (1) the dock-pill test failed: pill and link x differed by 0.5 px; (2) the patient-detail header-card test failed after the shell change.
Cause: (1) the centred dock lands on a half pixel, the test compared exactly; (2) extra wrapper divs inside `main` changed which box came first.
Fix: (1) compare within 1 px (checked separately that the pill really moves); (2) wrappers removed, `main` holds the page directly.
Verified by: `doctor-shell.spec.ts` and `doctor-detail.spec.ts` pass.
Prevention: none needed beyond the fix.
Category: test

### ERR-086 — 2026-12-06 — Ring marker drag scrolled the page on phones
Who: Raheem (found in manual testing) + Claude Code
Phase / task: Owner's manual testing (patient Home ring, FRONTEND_REDESIGN §7.2)
What happened: on a phone, dragging the "Wk" marker scrolled the whole page instead of moving the marker.
Cause: `touch-none` sat on the SVG `<g>` of the marker; phone browsers ignore `touch-action` on SVG child elements, so they started a page pan and cancelled the pointer drag.
Fix: `PregnancyRing.tsx` adds a non-passive `touchstart` listener on the marker that calls `preventDefault()` (React's touch listeners are passive); touches elsewhere still scroll.
Verified by: new touch test in `e2e/home-ring.spec.ts` fails without the fix (`Expected: true, Received: false`) and passes with it; `bash scripts/check_all.sh` → `All checks passed.`
Prevention: Lesson added; the touch test stays.
Category: logic

### ERR-087 — 2026-12-06 — Lint failed on a non-null assertion in the new touch test
Who: Claude Code
Phase / task: ERR-086 fix
What happened: `check_all.sh` stopped at lint: `home-ring.spec.ts 127:24 error Forbidden non-null assertion @typescript-eslint/no-non-null-assertion`.
Cause: `document.querySelector(sel)!` in the test.
Fix: explicit check that throws when the element is missing.
Verified by: second `check_all.sh` run → `All checks passed.`
Prevention: none needed beyond the fix (the lint rule caught it).
Category: test

### ERR-088 — 2026-12-07 — New status-bar test timed out on the theme radio
Who: Claude Code
Phase / task: patient redesign, `/mobile-native`
What happened: `shell.spec.ts` "phone status bar colour follows the in-app theme" hit the 60 s test timeout on `getByRole('radio', { name: 'Dark' }).check()`.
Cause: the theme switch hides the real radio visually and shows a styled label; Playwright waited for the hidden input to become clickable.
Fix: the test taps the visible "Dark" label, as a user does.
Verified by: the test passes alone; full phone-light run → 131 passed, 6 skipped. (One all-projects run had `quality.spec.ts` "patient screens … 44 px targets" fail once; it passed alone and in the phone-light run, so it was treated as load, not a defect.)
Prevention: none beyond the fix.
Category: test

### ERR-089 — 2026-12-07 — New LinkCards unit test found two links
Who: Claude Code
Phase / task: patient tappable cards
What happened: `LinkCards.test.tsx` "never links a non-http source" failed with "Found multiple elements with the role link".
Cause: this Vitest setup has no automatic `cleanup`, so earlier renders in the same file stayed in the DOM.
Fix: `afterEach(cleanup)` in the test file.
Verified by: `npm test` → 97 passed.
Prevention: a test file with more than one render adds `afterEach(cleanup)`.
Category: test

### ERR-090 — 2026-12-07 — Motion test read the wrong sheet after the bell was added
Who: Claude Code
Phase / task: notification bell (DEC-124)
What happened: `motion.spec.ts` "Log sheet slides in" expected `transition-duration` 0.3s and got 0s on phone-light and laptop-dark.
Cause: the test read the first `dialog[data-sheet]` in the page; the bell's closed sheet in the header now comes before the Log sheet.
Fix: both motion tests read `dialog[data-sheet][open]` (the open sheet), which is what they meant to measure.
Verified by: motion, notifications, shell, quality, worst-case E2E on phone-light + laptop-dark → 34 passed, 6 skipped.
Prevention: E2E selectors for sheets target the open one.
Category: test

### ERR-091 — 2026-12-07 — The L0 save vibrated twice
Who: Claude Code
Phase / task: success pulse (DEC-126)
What happened: the feedback E2E counted two vibrations after an L0 save instead of one.
Cause: the vibration ran in a mount effect of the advice screen; React StrictMode runs mount effects twice in development.
Fix: the vibration moved into the save request's `onSuccess` handler in `LogPage.tsx`.
Verified by: `e2e/feedback.spec.ts` on phone-light + laptop-dark → passed.
Prevention: one-time side effects (vibration, sounds) run in event or request handlers, not in mount effects.
Category: code

### ERR-092 — 2026-12-07 — The rubber band never moved
Who: Claude Code
Phase / task: rubber band (DEC-127)
What happened: the touch E2E saw no transform on `<main>` when pulling past the top.
Cause: reaching the edge gave a pull distance of 0, which the code treated as "pulled back", so it reset the start point on every move.
Fix: a move with distance 0 now returns early (`if (past === 0) return` in `rubberBand.ts`).
Verified by: `e2e/feedback.spec.ts` rubber band test → passed; unit tests for `rubber` → passed.
Prevention: a gesture test checks the moved state, not only that no error happened.
Category: code

### ERR-093 — 2026-12-07 — New feedback tests picked the wrong elements
Who: Claude Code
Phase / task: success pulse and rubber band (DEC-126, DEC-127)
What happened: the urgent test clicked several checkboxes ("Test warning sign 1" also matched 10–12) and the touch test never moved the page.
Cause: the name match was not exact; the touch started on the pregnancy ring, which handles its own touches and is correctly skipped.
Fix: `exact: true` on the name; the touch starts below the ring (y=560).
Verified by: `e2e/feedback.spec.ts` on phone-light + laptop-dark → passed.
Prevention: name selectors that share a prefix use `exact: true`; touch tests start on plain page content.
Category: test

### ERR-094 — 2026-12-07 — The production timing check crashed the Appointments page
Who: Claude Code
Phase / task: 400 ms check (DEC-128)
What happened: the one-off timing script showed an error screen on Appointments.
Cause: the script's mock answered `[]`; the API returns `{upcoming: [], past: []}`. A test-data mistake, not an app bug.
Fix: the mock was corrected; the permanent test uses the shared fixtures from `e2e/helpers.ts`.
Verified by: timing re-run → Appointments within 34–112 ms like the other tabs.
Prevention: mocks copy the response shape from `API.md` or the shared helpers, never a guess.
Category: test

### ERR-095 — 2026-12-07 — Three unrelated E2E tests failed once in the full run
Who: Claude Code
Phase / task: 400 ms fixes (DEC-128)
What happened: full E2E run: 254 passed, 3 failed (`snapshots.spec.ts` patient-log 1280 light, `doctor-admin.spec.ts` rule review, `symptoms.spec.ts` urgent button); the web server log showed "Failed to fetch dynamically imported module: .../src/app/App.tsx" on ports 5173 and 5174.
Cause: the Vite dev server could not serve the app module for a moment during the run, so those pages never loaded; not a code change (none of the three touches this session's code).
Fix: none needed in code; re-ran the failed tests (3 passed), then each 3 times on phone-light + laptop-dark (102 passed, 0 failed).
Verified by: the re-runs above.
Prevention: when a full run fails with "Failed to fetch dynamically imported module", re-run the failed tests before looking for a code cause.
Category: tool

### ERR-096 — 2026-12-07 — Screenshot update kept the old picture
Who: Claude Code
Phase / task: smaller "Change pregnancy dates" card
What happened: `--update-snapshots` reported "1 passed" but the saved Home screenshot still showed the large card.
Cause: the snapshot test allows 1% different pixels (`maxDiffPixelRatio: 0.01`); the smaller card changed less than that, so Playwright kept the old file.
Fix: re-ran with `--update-snapshots=all`, then looked at the saved picture.
Verified by: the saved `patient-home-375-dark` screenshot shows the small pill.
Prevention: after updating a screenshot, open the saved file; use `--update-snapshots=all` for small visual changes.
Category: tool

### ERR-097 — 2026-12-07 — Full E2E run broken by a second Playwright run
Who: Claude Code
Phase / task: smaller "Change pregnancy dates" card
What happened: full E2E: 242 passed, 15 failed with `net::ERR_CONNECTION_REFUSED at http://localhost:5173/...`.
Cause: while the full run was going, I started a second Playwright run (screenshot update); it reused the running dev servers and stopped them when it finished, so the full run lost its server.
Fix: re-ran the full suite with nothing else running.
Verified by: the clean full run (see HISTORY Session 59).
Prevention: never start a second Playwright run while one is going; wait for it to finish.
Category: tool

### ERR-098 — 2026-12-07 — Shell loading test fails about 1 run in 10
Who: Claude Code
Phase / task: smaller "Change pregnancy dates" card (found in the full run)
What happened: `shell.spec.ts` "while home loads: skeleton, no pulse with reduced motion" failed once in the full run (256 passed, 1 failed) and 1 of 10 repeats: `expect(pulse).toBe('none')`, received `""`.
Cause (likely): the test finds the first skeleton, then reads its animation in a second step; if React replaces that skeleton in between, the browser gives an empty style for the removed element. Not caused by this change (it happens before Home loads).
Fix (owner approved "Yes, fix it"): the check is now `await expect(skeleton).toHaveCSS('animation-name', 'none')`, which re-reads until it holds and checks the same thing.
Verified by: before: 10 repeats, 9 passed. After: 30 repeats on phone-light + laptop-dark, 30 passed; a copy without reduced motion fails (received "pulse"), so the test still catches a pulsing skeleton.
Prevention: style checks use `toHaveCSS` (retries) instead of a one-time `evaluate`.
Category: test

