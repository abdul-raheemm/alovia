# API — Alovia

**Version:** 1.0 · **Date:** 2026-11-16
This document finalises the routes that each module spec listed as "proposed". The agent may suggest changes **before** implementing them; once implemented, this file is the contract.

---

## 1. Conventions
- Base path: `/api/v1`. JSON only (except file upload: `multipart/form-data`).
- Auth: `Authorization: Bearer <Supabase JWT>` on every route except `GET /api/v1/health`.
- Role prefixes: `/patient/...` (patient role), `/doctor/...` (doctor role), `/admin/...` (admin role). A doctor route touching a patient also checks the assignment.
- IDs are UUIDs. Times are ISO-8601 with timezone. Dates are `YYYY-MM-DD`.
- Lists: `?limit=` (default 25, max 100) and `?cursor=`; response includes `next_cursor`.
- POSTs that create records accept an optional `Idempotency-Key` header (prevents duplicate submissions on retry).
- Interactive docs: FastAPI `/docs` in development only (disabled in production, Phase 8).

## 2. Response envelope

Success:
```json
{ "data": { }, "error": null }
```
Error:
```json
{ "data": null, "error": { "code": "VALIDATION_ERROR", "message": "Due date gives a pregnancy longer than 42 weeks.", "fields": { "due_date": "D2" } } }
```

## 3. Error codes

| HTTP | code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid input (spec codes such as V1, V2, D1–D3, E1, E2 go in `fields`) |
| 401 | `AUTH_REQUIRED` | Missing/expired/invalid token |
| 403 | `FORBIDDEN` | Wrong role, or patient not assigned to this doctor |
| 404 | `NOT_FOUND` | Resource missing or not visible to this user (same message either way) |
| 405 | `METHOD_NOT_ALLOWED` | The route exists but not for this HTTP method (owner decision 2026-11-17) |
| 409 | `CONFLICT` | e.g. genetic assessment already reviewed; invite already used |
| 413 | `FILE_TOO_LARGE` | Upload over the limit |
| 415 | `UNSUPPORTED_FILE_TYPE` | Upload format not allowed |
| 429 | `RATE_LIMITED` | Phase 8 |
| 503 | `SERVICE_UNAVAILABLE` | Database, storage or an external API is down |
| 500 | `INTERNAL_ERROR` | Anything unexpected (no internal details returned) |

---

## 4. Routes

### 4.1 System and account (Phase 1)
| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/health` | none | Liveness + models/rules loaded |
| GET | `/me` | any | User, role, linked patient/doctor record, consent status |
| POST | `/me/consent` | any | Record app-wide consent (`consent_version`, `age_confirmed_18_plus`) |
| GET | `/invites/{code}/check` | none | Check an invite link is valid before sign-up (returns only valid/invalid; rate-limited in Phase 8) |
| POST | `/patient/link` | patient | Link the new login to the invited patient record (code from the link), right after sign-up |

**`GET /invites/{code}/check`** → `data`: `{valid}`. Valid only if the code exists, is unused, not expired, and its patient record is not linked yet. Codes are case-insensitive.

**`POST /patient/link`** (valid token; no `users` row needed yet) body `{code}` → creates the `users` row (role `patient`, email from the token), links `patients.user_id`, marks the invite used, writes `audit_log` "invite used" — all in one transaction (DEC-036). Errors: every invalid invite → 404 `NOT_FOUND` "This invite link isn't valid. Please ask your doctor for a new one." (DEC-038); account already set up, or email already used → 409 `CONFLICT`; token without email → 400. Success → `data`: same shape as `GET /me`.

**`GET /me`** → `data`: `{user: {id, email, role}, patient: {id, name} | null, doctor: {id, name, specialty} | null, consent: {current_version, accepted}}`. `accepted` is true only for the current consent version. Never includes `patients.notes`. A valid token without a `users` row, or with `is_active = false`, gets 403 `FORBIDDEN` ("Your account is not set up yet."). Sign-in audit (Dashboard spec §20, owner decision 2026-11-17): the first `/me` call of a new Supabase sign-in session (the token's `session_id`) writes one `audit_log` row (`action` "signed in", `entity_type` "session", `entity_id` the session id, `patient_id` for patients, `details` `{role}`); later calls in the same session add nothing. Doctors and admins must accept the current consent once too: the doctor app shows the consent before anything else when `consent.accepted` is false (owner decision 2026-11-17).

**`POST /me/consent`** body `{consent_version, age_confirmed_18_plus}` (no other fields; boolean must be a real boolean). 400 `VALIDATION_ERROR` with `fields.consent_version` if not the current version, or `fields.age_confirmed_18_plus` if not true (DEC-023). Success → `data`: `{current_version, accepted: true}`; repeating it adds no second row.

### 4.2 Pregnancy Journey — Module 4 (Phase 2)
| Method | Path | Purpose |
|---|---|---|
| GET | `/patient/journey/home` | Everything for the home screen |
| PUT | `/patient/journey/dates` | Set/change dates (Journey §5) |
| GET | `/patient/journey/months/{month}` | Month detail |
| GET | `/patient/journey/calendar?from=&to=` | Calendar markers |
| GET, POST | `/patient/appointments` | List / create own |
| PUT, DELETE | `/patient/appointments/{id}` | Edit / delete own (patient-created only) |
| GET | `/patient/notifications` | Notification bell (DEC-124) |
| POST | `/patient/notifications/{id}/read` · `/dismiss` | |
| GET | `/patient/doctor-notes` | Shared notes |
| POST | `/patient/pregnancy-end` · `/patient/pregnancy-end/undo` | Journey §11 |

**`GET /patient/journey/home`** (linked patient with current consent; others 403) → `data`: `{state: no_date|active|past_due|beyond_42|ended, dates: {due_date, lmp_date, due_date_source}, pregnancy: {completed_weeks, days, days_to_go, content_week, trimester, month, is_estimate} | null, nav_items: [{key, label}], show_prototype_banner, messages: {key: approved text | null}, notices: [keys]}`. `pregnancy` is null when there is no due date or the pregnancy has ended; message texts are null until a doctor approves them (DEC-041), and the apps then show "[Text pending doctor approval]".

**`PUT /patient/journey/dates`** body is one of (Journey §5.1) `{option: "lmp", lmp_date}`, `{option: "due_date", due_date}`, `{option: "ultrasound", scan_date, ga_weeks, ga_days}`, each with optional `confirm_override` (boolean). 400 `VALIDATION_ERROR` with `fields.<input> = D1|D2|D3` (Journey §5.2); replacing a clinician/ultrasound date with an LMP estimate without `confirm_override: true` → 409 `CONFLICT` with `fields.confirm_override = msg_confirm_override_clinician_date` (§5.3). Success → the refreshed home data; `notices` carries `msg_dates_updated_by_clinician` when a clinician/scan date replaces an estimate. Every change is written to `pregnancy_date_history`.

Task 5 additions to the home payload: `months: [{month, week_start, week_end}]` (empty unless the pregnancy is active with a usable due date), `stage_items` (§8.1 content items for the content week, types `fetal_development`/`body_changes`; week item beats a month item of the same type), `size` (§7.2 row or null — no sourced value means no comparison), `next_appointment` (`{appointment_at, has_time, title}` or null; a date-only appointment counts for its whole day). A stored due date outside rule D2's range never crashes `/home`: it falls back to the onboarding state and is logged (defensive guard, owner 2026-11-17).

**Appointment shape** (home `next_appointment`, the list and the calendar; changed in task 6): `{id, appointment_at, has_time, date, time, title, note, source: patient|doctor, can_edit}`. `date` and `time` (`HH:MM:SS`, null for date-only) are the patient's local values in the config timezone (`appointment_at` is sent in that offset too); apps show them as they are. `can_edit` is true only for her own (§9.3).

**`GET /patient/journey/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD`** (inclusive local days) → `data`: `{start, end, milestones: [{date, kind: new_week|new_month|new_trimester|term|due_date, value}], appointments: [...], suggested_checkups: [{date, label}], suggested_source: {publisher, title, url, date_accessed} | null}`. Suggested check-ups (§9.2, DEC-056) come only from the official schedule in `config.yaml` and only for an active dated pregnancy. `start`/`end` are §9.1's navigation range (pregnancy start to due date + 2 weeks); they and the milestones are null/empty unless the pregnancy is active with a usable due date (§11.3: no baby markers after the end). `from` after `to` → 400 `VALIDATION_ERROR` (`fields.to`). Symptom dots arrive in Phase 3; suggested check-ups stay off (`suggested_checkups_enabled: false`, R3).

Appointment dates and calendar `from`/`to` must be between 1900-01-01 and 2999-12-31 (outside that a local date cannot be stored and read back; 400 `VALIDATION_ERROR`). Patient changes to dates, appointments and pregnancy status each add an `audit_log` row in the same transaction (DEC-049; `details` empty: no clinical values).

**`GET /patient/appointments`** → `data`: `{upcoming, past}`; upcoming soonest first, past most recent first; a date-only appointment is upcoming for its whole day. **`POST`** body `{date, time?, title, note?}` (no other fields; title 1-100 characters after trimming, note up to 500, an empty note is stored as none) → 201 with the appointment; `source` is always `patient`. **`PUT /{id}`** same body → the appointment. **`DELETE /{id}`** → `data: null` (hard delete, DATABASE.md §8). Editing or deleting a doctor-added appointment → 403 `FORBIDDEN`; another patient's or a missing one → 404 `NOT_FOUND`.

**`GET /patient/notifications`** → first creates the notifications that are due (Journey §10.2: on app open; at most one per `(patient, type, target_ref)`), then `data`: unread, undismissed `[{id, type, target_ref, created_at}]`, newest first. Created now: `new_week` / `new_month` (`target_ref` = the current content week / month; active pregnancy with a usable due date only; not back-filled), `appointment_soon` (appointment id; within `appointment_notice_hours`, a date-only one while its day has not passed), `doctor_note` (note id; each shared note). After the pregnancy ends, `new_week`/`new_month` are neither created nor returned (§11.3). `result_available`, `genetic_reviewed`, `dates_updated` come with the doctor actions (Phases 4-5). **`POST /patient/notifications/{id}/read`** and **`/dismiss`** → `data: null`; either removes it from the bar; another patient's or a missing id → 404.

**`GET /patient/doctor-notes`** → `data`: `[{id, body, doctor_name, created_on, related_ref}]`, only `visible_to_patient` notes, newest first; `created_on` is the local day (config timezone). Read-only.

**`POST /patient/pregnancy-end`** body `{status: ended_birth|ended_loss|ended_not_specified, inform_doctor}` (`inform_doctor` is required and must be a real boolean: the question has no default, §11.2; no other fields) → the refreshed home data. Stores `pregnancy_status`, `pregnancy_ended_at`, `doctor_informed_of_end`, logs the status change in `pregnancy_date_history`, and only when `inform_doctor` is true adds a `pregnancy_ended` inbox item (`ref_table` `pregnancy_date_history`, `ref_id` that row) in the same transaction. Already ended → 409 `CONFLICT`. **`POST /patient/pregnancy-end/undo`** → back to `active` within `resume_window_days` of the end (§11.6), logged in `pregnancy_date_history`; an inbox item already sent stays. Not ended, or the window has passed → 409. The home data also carries `helplines: [{label, numbers, source_title, source_url, date_accessed}]` (§13.3, from `messages.yaml`, DEC-057). The home data carries `ended: {status, ended_at, undo_until}` (`undo_until` null once the window has passed) when `state` is `ended`.

Phase 3 additions to the Journey: the home data carries `logged_today` (a check-in exists on her local day) and `weekly_summary: {week_start, week_end, days_logged, top_symptoms: [{symptom, label, count}] (up to 3), red_flag_days, common_at_stage: [content items]} | null` (null after the end; the week is Sunday to Saturday); the calendar carries `symptom_days: [{date, levels}]` (Journey §9.2: a dot for any check-in, a red-flag icon when a level is L1 or L2).

**`GET /patient/journey/months/{month}`** (1-9; linked patient with consent) → `data`: `{month, week_start, week_end, is_current, items}` with all content types for that month. 404 once the pregnancy has ended (§11.3: month cards stop).

### 4.3 Symptom Tracking — Module 7 (Phase 3)
| Method | Path | Purpose |
|---|---|---|
| GET | `/patient/symptoms/vocabulary` | Symptom list filtered by pregnancy week |
| POST | `/patient/symptoms/checkins` | Validate, run rules, save; returns level + message keys (never pattern changes) |
| GET | `/patient/symptoms/checkins` | Own history |
| GET | `/patient/symptoms/charts` | Own chart data |

### 4.4 Genetic Risk — Module 3 (Phase 4)
| Method | Path | Purpose |
|---|---|---|
| POST | `/patient/genetic/assessments` | Submit, run engine, save |
| GET | `/patient/genetic/assessments` · `/{id}` | Own history / one |

**Genetic routes (Phase 4, details):** `POST /patient/genetic/assessments` body `{haemoglobin_group: {mother: {status, evidence?}, father: {...}, previous_child}, haemophilia: {entry, mother?, father?, previous_child?}, marfan: {...}, consanguinity}` (unknown fields refused; no field for the baby's sex, §11.3) → 201 with the patient view. Errors: 400 `VALIDATION_ERROR` with `fields.<path> = E1|E2` (nothing saved). The engine result (§8.2, plus a top-level `message_keys` and `rule_id` naming the rule row or the C/F/E code that decided each condition) is saved as `pending_review` with `genetic_pending` (and `genetic_high_priority` when priority is high) inbox items in the same transaction. Patient view `{assessment_id, created_at, rules_version, review_status, show_numbers_to_patient, conditions, flags, message_keys, disclaimer_key, doctor_note, reviewed_at, inputs}`: outcomes are null while `show_numbers_to_patient` is false (setting off and not yet reviewed); the doctor-only priority is not included. `GET` lists her assessments newest first; `GET /{id}` → 404 for another patient's. The Journey home carries `genetic_check: reviewed|sent_to_doctor|needs_testing|pending_review|null` (§10.4, DEC-073).

### 4.5 Shared results (Phase 5)
| Method | Path | Purpose |
|---|---|---|
| GET | `/patient/results` | Shared fetal/maternal results only (template + doctor message) |

### 4.6 Doctor — Module 6 and doctor sides of other modules (Phase 5)
| Method | Path | Purpose |
|---|---|---|
| GET | `/doctor/patients` | Patient list (Dashboard §6) |
| GET | `/doctor/patients/{id}` | Patient detail / Overview tab (Dashboard §5.1; added in Phase 5 task 2 — §24 names are `[OPEN]`) |
| POST | `/doctor/patients` · PUT `/doctor/patients/{id}` | Create / edit |
| POST | `/doctor/patients/{id}/invite` | Create invite link with a one-time code (returned once) |
| GET | `/doctor/inbox` · POST `/doctor/inbox/{id}/seen` | Inbox |
| GET | `/doctor/predictions/schema/{model}` | Field list (`fetal` / `maternal`) |
| POST | `/doctor/patients/{id}/predictions/{model}` | Convert units, check ranges, predict, save |
| GET | `/doctor/patients/{id}/predictions?model=` | History |
| GET | `/doctor/patients/{id}/trends` | Trend data |
| POST | `/doctor/predictions/{model}/{result_id}/share` | Share with patient |
| GET | `/doctor/patients/{id}/symptoms` | Timeline, levels, pattern changes, charts |
| GET | `/doctor/genetic/review-queue` | Pending assessments |
| GET | `/doctor/patients/{id}/genetic` | All of the patient's assessments, doctor view (added in task 4) |
| POST | `/doctor/genetic/assessments/{id}/review` | Confirm with note |
| POST | `/doctor/genetic/assessments/{id}/correct` | Corrected inputs → new assessment |
| GET, POST | `/doctor/patients/{id}/records` | List / upload |
| GET | `/doctor/records/{id}/download` | Short-lived signed URL |
| GET, POST | `/doctor/patients/{id}/notes` · POST `/doctor/notes/{id}/share` | Notes |
| GET, POST | `/doctor/patients/{id}/appointments` · PUT, DELETE `/doctor/appointments/{id}` | Doctor-created appointments |
| PUT | `/doctor/patients/{id}/dates` · POST `/doctor/patients/{id}/pregnancy-end` | Dates / status |
| GET | `/doctor/rules` · POST `/doctor/rules/{module}/signoff` (item key in the body) · GET `/doctor/rules/{module}/export` | Rule review |
| GET | `/doctor/patients/{id}/audit` | The patient's activity log entries (§4, §20) |

**Doctor home routes (Phase 5 task 2, details).** All need an active doctor with the current consent (`get_doctor`); `{id}` routes also need an active assignment, else 404 `NOT_FOUND` (not assigned, removed and unknown look the same). `GET /doctor/patients` → rows `{id, name, linked, ga_weeks, ga_days, due_date, fetal, maternal, genetic, symptom, unseen_count, pregnancy_status, group}` in the §6 default order (groups 1-4; newest defining item first inside groups 1-3; group 4 by name); `fetal`/`maternal` = `{predicted_class, created_at}` of the latest result, `genetic` = `{review_status, priority, created_at}`, `symptom` = `{level, created_at}`; GA only while the pregnancy is active. Search and filters run in the doctor app. `GET /doctor/patients/{id}` → the same fields plus `age, notes, due_date_source, doctors: [{id, name, is_primary}]`. `POST /doctor/patients` `{name (1-100, trimmed), age? (18-120), notes? (≤1000)}` → 201 detail; the creator is assigned and primary; audit `patient created`. `PUT /doctor/patients/{id}` same body → detail; audit `patient edited`. `POST /doctor/patients/{id}/invite` → 201 `{link: <PATIENT_APP_URL>/join?code=…, expires_at}`; cancels any unused earlier code (it expires now, database time); 409 `CONFLICT` when the record already has a login; audit `invite created`. `GET /doctor/inbox?seen=false|true` → `[{id, patient_id, patient_name, type, ref_table, ref_id, created_at, seen_by_name, seen_at}]`: unseen = all, newest first, `ai_note_flag` after every rule-based item; seen = newest 100 by `seen_at`. `POST /doctor/inbox/{id}/seen` → the item; the first doctor's `seen_by`/`seen_at` are kept (a conditional update), audit `inbox item seen` once.

**Prediction routes (Phase 5 task 3, details).** `GET /doctor/predictions/schema/{fetal|maternal}` → `{model, groups: [{label, fields: [{feature, label, range: {min, max}, unit: {name, model_unit, other_unit, default} | null}]}], limitation_keys, messages, conversions: {hba1c|glucose|temperature: {multiply, divide, add}}}` (feature list from the model's feature-order file; sections, labels, units and formulas from `rules/dashboard/config.yaml`; ranges from the range files). `POST /doctor/patients/{id}/predictions/{model}` `{values: {feature: number} (every input, finite), units: {hba1c, glucose, temperature} (maternal only, each the model or the other unit)}` → 201 result; unknown/missing fields → 400 `VALIDATION_ERROR` with `fields.values.<feature>` / `fields.units.<name>`. The backend converts to model units, records out-of-range inputs (the prediction still runs), runs the unchanged model and saves `input_values` (model units), `entered_values` (`{feature: {value, unit}}`), `range_warnings`, `entered_by`, `model_version` ("XGBoost <trained_on>"); audit `prediction run`. Result `{id, model, created_at, predicted_class, confidence, class_probabilities, top_contributing_factors, input_values, entered_values, range_warnings, model_version, entered_by_name, hba1c_note, share}`; `hba1c_note` (maternal) follows §9.5 from the latest genetic assessment's mother haemoglobin status. `GET /doctor/patients/{id}/predictions?model=` → newest first. `GET /doctor/patients/{id}/trends` → `{maternal_features, fetal_features, maternal: [{result_id, created_at, ga_week, predicted_class, values}], fetal: [...]}` oldest first, model units, fetal values limited to `fetal_trend_features`. `POST /doctor/predictions/{model}/{result_id}/share` `{doctor_message? (≤1000)}` → 201 result with `share`; template `result_template_{model}_{class}`; 409 when already shared; 404 when not assigned; audit `result shared`. The patient detail also carries `hba1c_note`.

**`GET /patient/results`** (linked patient with consent) → `[{id, result_type, result_date, shared_at, template_key, template_text (null = pending approval), doctor_message, doctor_name}]` newest share first; never class probabilities, confidence or factors. Each share also yields one `result_available` notification (target `/results`).

**Task 4 routes (details).** Genetic: the queue lists pending assessments of assigned patients that no correction replaced, high priority first, then oldest; items are the doctor view `{id, patient_id, patient_name, created_at, rules_version, review_status, priority, risk_indicated, result (engine output with numbers), inputs, doctor_note, reviewed_at, reviewed_by_name, supersedes_id, replaced, by_doctor}`. `POST .../review` `{doctor_note (1-2000, required)}`; `POST .../correct` `{inputs (as the patient POST), doctor_note}` → 201 new row (`supersedes_id` = old, `submitted_by` = the doctor, reviewed at once; the old row is untouched). Both lock the row and answer 409 `Already reviewed by <name>.` when it was reviewed or corrected; 404 when not assigned; 400 for E1/E2. The note is also saved as a shared doctor note with `related_ref = genetic_assessment:<id>`; the patient gets one `genetic_reviewed` notification (not a `doctor_note` one) per reviewed assessment; audit `genetic reviewed` / `genetic corrected`. Symptoms: `GET /doctor/patients/{id}/symptoms` → `{checkins: [patient history fields + pattern_changes: [{code, symptom}]], charts (as the patient charts), labels, puqe_bands}`, read-only. Notes: `GET` all notes (private and shared) newest first `[{id, body, visible_to_patient, doctor_name, created_at, related_ref}]`; `POST {body (1-2000), visible_to_patient}` → 201, audit `note written`; `POST /doctor/notes/{id}/share` → false→true only (409 if already shared), audit `note shared`. Appointments: list as the patient list with `can_edit` true for doctor-added ones; POST/PUT/DELETE use the patient's body; doctors change only doctor-added appointments (403 for the patient's), the patient only hers (§25 test 11). Dates: `PUT /doctor/patients/{id}/dates` accepts option `due_date` (clinician-confirmed) or `ultrasound` only; Journey rules incl. D2 → 400 with the field; returns the patient detail; the patient gets a `dates_updated` notification for each doctor change. Status: `POST /doctor/patients/{id}/pregnancy-end` `{status}` → patient detail; 409 when not active; no `pregnancy_ended` inbox item.

**Records (Phase 5 task 5, details).** `GET /doctor/patients/{id}/records` → `[{id, file_type, original_filename, note, uploaded_at, uploaded_by_name}]` newest first. `POST /doctor/patients/{id}/records` multipart: `file`, `file_type` (`ultrasound`/`blood_report`/`prescription`/`other`), `note?` (≤500) → 201; extension (pdf, jpg/jpeg, png, from `record_formats`) **and** file signature must match, else 415 `UNSUPPORTED_FILE_TYPE`; over `record_max_mb` → 413 `FILE_TOO_LARGE`; storage down or not configured → 503 (nothing saved). Stored in the private bucket at `patients/{patient_id}/{uuid}.{ext}` (never replaced); other assigned doctors get a `record_uploaded` inbox item; audit `record uploaded`. `GET /doctor/records/{id}/download` → `{url, expires_in}`: a signed link valid `signed_url_minutes`; audit `record downloaded`. All need an active assignment (404 otherwise). Not deleted in v1; no patient route in v1 (`[OPEN]`).

**Task 6 routes (details).** Rule review (doctor): `GET /doctor/rules` → `[{module: genetic|symptom|journey, rules_version, total, checked, rows: [{key, item_id, section, what_to_check, current_value, source, checked (null = not signed), comment, doctor_name, signed_at}]}]`; rows are the CSV sheets' rows (66 / 50 / 72), key `<section number>:<id>`; the Journey version is `j-<hash of its rows>` (DEC-099). `POST /doctor/rules/{module}/signoff` `{key, checked, comment?}` → 201 row (append-only; newest wins), 404 unknown key, audit `rule signed off`. `GET /doctor/rules/{module}/export` → `text/markdown` attachment `rule_review_signoff_{module}.md`. With `require_signoff: true` the backend refuses to start while any current row is unchecked (DEC-081). Admin (admin role + consent; doctors and patients 403): `GET /admin/doctors` → `[{id, name, specialty, email, is_active, patient_count}]`; `POST /admin/doctors` `{email, name, specialty?}` → 201 (Supabase invite email with redirect `<DOCTOR_APP_URL>/set-password`; then users + doctors rows; 409 if the email exists here or in Supabase; audit `doctor invited`); `PUT /admin/doctors/{id}` `{name, specialty?, is_active}` (audit `doctor edited` / `doctor deactivated` / `doctor reactivated`); `GET /admin/assignments?q=` → patients by name (max 50) with `doctors: [{doctor_id, name, is_primary, is_active}]`; `POST /admin/assignments` `{patient_id, doctor_id, is_primary?}` adds a doctor (409 if already assigned or deactivated) or makes an assigned one primary (one primary at most); `DELETE /admin/assignments?patient_id=&doctor_id=` removes (rows kept with `removed_at`), 409 for the last doctor (§25 test 14); audit `assignment changed`. `GET /admin/audit?actor=&action=&day_from=&day_to=` → newest 200 `[{id, created_at, actor_email, actor_role, actor_name, action, entity_type, entity_id, patient_id, patient_name}]` (days in the app timezone); `GET /admin/audit/actions` → action names. Doctor: `GET /doctor/patients/{id}/audit` → the same entries for an assigned patient.

### 4.7 AI drafts (Phase 6, flags off by default)
| Method | Path | Purpose |
|---|---|---|
| POST | `/doctor/ai/summary/{patient_id}` | AI-1 |
| POST | `/doctor/ai/share-draft/{model}/{result_id}` | AI-2 |
| POST | `/doctor/ai/genetic-draft/{assessment_id}` | AI-3 |
| POST | `/doctor/ai/drafts/{id}/outcome` | Record accepted/edited/rejected |
(AI-4 runs inside `POST /patient/symptoms/checkins`; no route.)

### 4.8 Admin (Phase 5)
| Method | Path | Purpose |
|---|---|---|
| GET, POST | `/admin/doctors` · PUT `/admin/doctors/{id}` | Invite, edit, deactivate |
| GET, POST, DELETE | `/admin/assignments` | Assign / remove, set primary |
| GET | `/admin/audit` · `/admin/audit/actions` | Activity log (no clinical values) and its action names |
| GET | `/admin/deletion-requests` · POST `/admin/deletion-requests/{id}/execute` | Phase 8 |

### 4.9 Privacy (Phase 8)
| Method | Path | Purpose |
|---|---|---|
| POST | `/me/deletion-request` | Patient requests deletion of her data |

### 4.10 Knowledge Assistant — Module 5 (Phase 7)
| Method | Path | Purpose |
|---|---|---|
| POST | `/patient/assistant/messages` | Ask; returns answer, sources, flags |
| GET | `/patient/assistant/history` | Own chat history |
| POST | `/patient/assistant/messages/{id}/feedback` | Up / down |

---

**Symptom routes (Phase 3, details):** `GET /patient/symptoms/vocabulary` → `{logging_open, pregnancy_week, severities, durations, labour_durations, body_areas, common: [...], warning: [... offered at this week], puqe_questions, puqe_source, puqe_bands: [{band, min, max}], draft_ttl_minutes}` (the last two added 2026-11-21 for the redesigned Log, DEC-109). `POST /patient/symptoms/checkins` body `{source: form|urgent_button, entries: [{symptom, severity?, duration?, body_area?, with_vision_problems?, with_swelling?, unable_to_keep_fluids?, puqe_answers?: [3 × 1-5], food?, name?, appetite?, occurred_at?: "HH:MM", notes? (≤500)}]}` (unknown fields refused) → 201 `{checkin_id, created_at, pregnancy_week, red_flag_level, matched_rules, message_keys}`. Errors: 400 `VALIDATION_ERROR` with `fields.<entries.N.field> = V1|V2` (nothing saved); 409 after the pregnancy has ended (DEC-064). An engine failure saves L2 with `["ERR"]` and `msg_safe_fallback` (V3). The check-in, its entries and the doctor inbox items (`symptom_l1`/`symptom_l2`, one `pattern_pN` per pattern code) are saved in one transaction. `GET /patient/symptoms/checkins` → own check-ins newest first with `entries` and `local_date`; `GET /patient/symptoms/charts` → `{symptoms: [{symptom, label, points: [{local_date, pregnancy_week, severity, duration}]}], puqe: [{local_date, pregnancy_week, score, band}]}`. Pattern changes never appear in patient responses (§14 test 8).

## 5. Example — create a symptom check-in

Request:
```json
POST /api/v1/patient/symptoms/checkins
{
  "source": "form",
  "entries": [
    { "symptom": "headache", "severity": "severe", "duration": "1_to_6_hours",
      "with_vision_problems": true, "with_swelling": false }
  ]
}
```
Response:
```json
{ "data": { "checkin_id": "…", "red_flag_level": "L1",
            "matched_rules": ["L1-03"],
            "message_keys": ["msg_level1_go_now"] },
  "error": null }
```

## 6. API Rules
- Validate every input in the backend; never trust the frontend.
- Check role and assignment on every request.
- Return the envelope and codes above; never stack traces or SQL errors.
- Never return another patient's data; "not found" and "not allowed" for patient resources both return 404 to avoid revealing existence.
- Keep the OpenAPI schema generated by FastAPI in sync; the frontend `shared` package types are generated from it (`npm run gen:api`).
