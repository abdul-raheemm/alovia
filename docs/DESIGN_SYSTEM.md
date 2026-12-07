# Design System — Alovia

**Version:** 1.0 · **Date:** 2026-11-16
**Status:** Palette and fonts proposed and contrast-checked; the owner approves visually in Phase 1 (`[CONFIRM]`). Agents must use these tokens, never ad-hoc colours or sizes.

---

## 1. Design Direction

| | Patient app | Doctor app |
|---|---|---|
| Style | Soft, card-based, calm (inspired by cycle-tracker apps like Clue) | Clean, clinical, information-dense |
| Mood | Warm, reassuring, gentle | Focused, trustworthy, efficient |
| Primary layout | Phone first | Laptop first |

**Principles**
- Safety first: warning messages are always visible, high-contrast, and never decorative.
- Calm by default: no alarming colours unless something is actually urgent.
- One accent family: soft lavender in both apps; the patient side is warmer, the doctor side cooler.
- Never rely on colour alone: every status has a text label and an icon.
- Educational content, the patient's own data and doctor-confirmed information always look different (Journey D15).

---

## 2. Brand

- **Name:** Alovia
- **Logo:** a simple letter mark "A" in white on a lavender circle (patient: `--color-primary` patient light; doctor: doctor primary). Wordmark "Alovia" in the heading font. `[OPEN]` a real logo later.
- **Voice:** patient side: warm, short sentences, no jargon, never alarming unless urgent. Doctor side: precise, neutral, clinical terms allowed.

---

## 3. Colour tokens

Implemented as CSS variables in `frontend/packages/ui/src/styles/tokens.css`, mapped to Tailwind. Each app sets `data-app="patient"` or `data-app="doctor"`; each theme sets `data-theme="light"` or `"dark"` (default follows the system setting; the user can override).

### 3.1 Patient app

| Token | Light | Dark |
|---|---|---|
| `--color-primary` (buttons, links) | `#6B4FBB` | `#B9A6F2` |
| `--color-on-primary` (text on primary) | `#FFFFFF` | `#1A1430` |
| `--color-primary-soft` (tinted cards, chips) | `#EFE9FB` | `#2C2440` |
| `--color-accent` (decorative only, never text) | `#F6C9B4` (soft peach) | `#5A3F38` |
| `--color-bg` | `#FBF8FF` | `#17141F` |
| `--color-surface` | `#FFFFFF` | `#221D2E` |
| `--color-text` | `#2B2440` | `#EEEAF6` |
| `--color-text-muted` | `#5E5873` | `#B4ACC8` |
| `--color-border` | `#E6E0F2` | `#3A3350` |

### 3.2 Doctor app

| Token | Light | Dark |
|---|---|---|
| `--color-primary` | `#4F3FA8` | `#A79BF0` |
| `--color-on-primary` | `#FFFFFF` | `#14112B` |
| `--color-primary-soft` | `#ECEAF8` | `#262344` |
| `--color-secondary` (charts, secondary actions; teal kept from the test frontend) | `#25606D` | `#5FB3C2` |
| `--color-bg` | `#F6F7FB` | `#12151D` |
| `--color-surface` | `#FFFFFF` | `#1B1F2A` |
| `--color-text` | `#1E2230` | `#E8EAF2` |
| `--color-text-muted` | `#4E566A` | `#A3AABB` |
| `--color-border` | `#DDE1EA` | `#2E3445` |

**Glass layer (doctor app only, DEC-119; `apps/doctor-web/src/index.css`).** Backdrop stops `--glass-bg-base` / `-a` / `-b` (light `#E6E3F5` / `#CDC2F5` / `#B7DFE4`, dark `#0E1018` / `#2C2462` / `#0E333C`) as radial gradients; surfaces `--glass-rail` (top bar, docks), `--glass-stage` (page holder) and `--glass-card` (panels, tiles, sign-in box), translucent white (light) or surface colour (dark), with a gloss sweep, a 1 px rim and `blur(22px) saturate(1.5)` on the rail and stage. Text keeps the tokens above; `glass.test.ts` checks text, muted, primary, urgent and caution reach 4.5:1 on every surface over every stop, in both themes. `prefers-reduced-transparency`, `prefers-contrast: more` and forced colours get solid `--color-surface`. Table cells break only between words (the table scrolls sideways).

### 3.3 Status colours (both apps)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-urgent` (L1, errors) | `#B42318` | `#F97066` | Level 1 red flag, destructive actions, errors |
| `--color-caution` (L2, warnings) | `#93370D` | `#FDB022` | Level 2 red flag, warnings |
| `--color-success` | `#1F6B4A` | `#6CC79C` | Saved, completed |
| `--color-info` | = primary | = primary | Neutral information |

Status backgrounds use the same hue at about 10% opacity, with the text in the full colour.

### 3.4 Contrast check (WCAG 2.1 AA, computed 2026-11-16)

| Pair | Ratio |
|---|---|
| Patient light: text on bg | 13.98 |
| Patient light: muted text on bg | 6.40 |
| Patient light: white on primary (button) | 6.07 |
| Patient light: primary link on bg | 5.77 |
| Patient light: urgent / caution / success on white | 6.57 / 7.52 / 6.44 |
| Doctor light: text / muted on bg | 14.79 / 6.85 |
| Doctor light: white on primary / on secondary | 8.05 / 7.06 |
| Patient dark: text / muted on bg | 15.34 / 8.37 |
| Patient dark: button text on primary / primary on bg | 8.26 / 8.48 |
| Patient dark: urgent / caution on bg | 6.52 / 9.87 |
| Doctor dark: text / muted on bg | 15.19 / 7.84 |
| Doctor dark: button text on primary / secondary on bg | 7.50 / 7.57 |

| Dark success on bg (patient / doctor) | 8.90 / 8.94 |
| Doctor dark: urgent / caution on bg | 6.55 / 9.92 |
| Doctor light: urgent on bg | 6.14 |
| Patient light: primary / text on primary-soft | 5.12 / 12.40 |
| Patient dark: text on primary-soft | 12.37 |
| Dark: urgent button text (`--color-bg`) on urgent, patient / doctor | 6.52 / 6.55 (same pair as urgent on bg; white on dark urgent would fail) |

| Patient light: ring arcs 1 / 2 / 3 on bg | 3.39 / 4.20 / 5.77 (graphics, ≥ 3:1) |
| Patient light: ring arcs 1 / 2 / 3 on surface | 3.56 / 4.41 / 6.07 (graphics) |
| Patient dark: ring arcs 1 / 2 / 3 on bg | 4.27 / 5.85 / 8.48 (graphics) |
| Patient dark: ring arcs 1 / 2 / 3 on surface | 3.85 / 5.27 / 7.64 (graphics) |

All text pairs pass AA for normal text (≥ 4.5); the ring arcs are graphics and pass 3:1 (re-computed 2026-11-21). Any new colour pair must be checked before use and added here.

### 3.5 Ring tokens (patient app only, DEC-105; `FRONTEND_REDESIGN.md` §5.2)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-arc-1` | `#907BCC` | `#8073A8` | Start of the ring line (week 0); fallback stroke for trimester 1 |
| `--color-arc-2` | `#8169C5` | `#9989C8` | Fine inner line (60%); fallback stroke for trimester 2 |
| `--color-arc-3` | `#6B4FBB` | `#B9A6F2` | The line at today, the today dot and the trimester dots; fallback stroke for trimester 3 |
| `--color-track` | = `--color-border` | = `--color-border` | Not used by the ring since DEC-120 |

Tints of the primary only; no new hue. Since DEC-120 the elapsed line is mixed week by week from arc-1 to arc-3 (`color-mix` in oklab; every mix lies between two tones that pass 3:1). Weeks still to come are a dotted guide in `--color-muted` (decorative). The doctor app does not use the ring.

---

## 4. Typography

Fonts are **self-hosted** through `@fontsource-variable` packages (no Google Fonts CDN, so no third-party requests). All are SIL Open Font Licence. Decided by DEC-111 (2026-11-21).

| | Patient app | Doctor app |
|---|---|---|
| Display (`--font-display`: H1 and H2, incl. the Home week headline / ring headline; big numerals) | **Fraunces** (variable, optical size axis) | **Geist** (same as body) |
| Body and UI (`--font-sans`) | **Figtree** (variable) | **Geist** (variable) |
| Numbers in tables/charts | Figtree, tabular figures | Geist, tabular figures |

Safety, urgent and clinical-message text (advice screens, the urgent page, warning signs, the medical disclaimer, genetic conditions and results, the PUQE score) is **always `--font-sans`**, never the serif: such headings carry the `font-sans` class. H3 and smaller stay on the sans. Headings use `text-wrap: balance`, paragraphs `text-wrap: pretty`; display text has letter-spacing -0.01em.

| Style | Size / weight / line height |
|---|---|
| H1 | 28px / 700 / 1.25 (32px on ≥ 1024px) |
| H2 | 22px / 700 / 1.3 |
| H3 | 18px / 600 / 1.35 |
| Body | 16px / 400 / 1.5 (never smaller for patient body text) |
| Small | 14px / 400 / 1.45 |
| Caption | 12px / 500 / 1.4 (doctor tables only; never for safety text) |

---

## 5. Spacing
Base unit **4px**. Scale: 4, 8, 12, 16, 24, 32, 48, 64, 96 (Tailwind default spacing). Patient cards use 16–24px padding; doctor tables use 8–12px cell padding.

## 6. Border radius
| Token | Patient | Doctor |
|---|---|---|
| Small | 8px | 6px |
| Medium | 16px | 8px |
| Large | 24px | 12px |
| Pill | 9999px | 9999px |

## 7. Shadows
Small: `0 1px 2px rgb(0 0 0 / 0.06)`. Medium: `0 4px 12px rgb(0 0 0 / 0.08)`. Large (dialogs): `0 12px 32px rgb(0 0 0 / 0.12)`. In dark mode, use borders instead of shadows.

## 8. Buttons
- **Primary:** `--color-primary` background, `--color-on-primary` text, medium radius, min height 44px (touch target), clear verb label ("Save symptom", not "OK").
- **Secondary:** surface background, primary text, 1px primary border.
- **Danger:** urgent colour; always followed by a confirmation dialog.
- **Disabled:** 40% opacity, `aria-disabled`, still readable.
- **Loading:** label stays, spinner inside, button disabled.

## 9. Inputs
Long forms stay within a readable width on laptops (`max-w-xl` to `max-w-3xl`); long words (names, emails) break instead of widening the page (`overflow-wrap: anywhere` on the root, DEC-118). Label always visible above the field (no placeholder-only labels). Focus: 2px primary outline + 2px offset. Error: urgent-coloured border, message below with icon, `aria-describedby`. Units shown inside the field on the right (e.g. "mmol/mol").

**Chips (patient Log, FRONTEND_REDESIGN §7.5):** a real checkbox (symptom) or radio (single choice) covering the whole chip invisibly; at least 44 px, pill shape; off: `primary-soft` wash with a 1 px border; on: `primary` fill, `on-primary` text and a check icon; press scales to 0.97 (none with reduced motion); focus ring on the chip.

**More list (patient):** each More section has its heading outside a card, like the Home sections; the card holds full-width rows (at least 56 px, hairline dividers, a muted chevron) instead of loose underlined links.

**Browser surfaces (both apps):** native controls follow the theme (`color-scheme` light/dark, `accent-color` and caret in `primary`); selected text uses `primary-soft`. Phones (mobile-native): no tap-highlight flash; links dim to 60 % at once when pressed and fade back over 150 ms; controls use `touch-action: manipulation` and their labels cannot be long-press selected; sheets and Log panes contain their own overscroll; the patient status bar (`theme-color`) is the header's `surface` colour for the theme chosen in the app.

**Pregnancy ring (patient Home, FRONTEND_REDESIGN §7.2):** SVG 320×320, radius 140; one fine "henna" line (stroke 10) up to today, deepening from `--color-arc-1` to `--color-arc-3`, with a fine inner line and dots where trimesters 2 and 3 begin; 3° trimester gaps; weeks to come as a dotted guide (DEC-120); 300 px wide on phones, 340 px on laptops; the drag marker is a 44 px `surface` bubble with a `primary` outline and `text` label; the month image sits on a round disc (`surface`, white in dark mode). Float 4 px / 6 s, a 300 ms month fade only when a new month starts (not on each Home visit) and, on the first Home load, the henna line drawing in week by week (DEC-123), all off with reduced motion.

**Calendar (patient, FRONTEND_REDESIGN §7.6, DEC-115):** cells at least 44 px; rows are pregnancy weeks with a "W24" gutter; today = 2 px `primary` outline and bold numeral; markers: `primary` dot = check-in, L1 `triangle-alert` in `urgent`, L2 `circle-alert` in `caution` (a different shape), calendar icon = appointment, flag = milestone (new weeks are in the gutter), dashed `primary` outline = suggested check-up; never faded colours; up to two markers plus "+n". Phone: month list + bottom sheet; laptop: one month + right panel.

**Sheets:** native `<dialog>` opened as a modal (DEC-113). Phone: full screen with an X; laptop: right panel, 480 px. Esc closes.

## 10. Cards
Patient: surface, large radius, 20px padding, small shadow (light) / border (dark). Doctor: surface, medium radius, 16px padding, border. **Content-type marking (Journey D15):** educational content = primary-soft background with a small "Learn" label at the start of the source line (DEC-121); patient's own data = surface with "You logged"; doctor-confirmed = surface with a doctor icon and "From your doctor".

## 11. Navigation
- **Patient, phone:** bottom nav bar with the items from `rules/journey/config.yaml` `nav_items` (DEC-040, DEC-112): Home, Calendar, Log (raised 56 px filled centre circle), Visits (opens Appointments), More. 64 px plus the safe-area inset, labels always shown in full at 14 px (12 px below 360 px wide, so "Calendar" fits on a 320 px phone), the current tab on a `primary-soft` pill. Doctor notes is under More, with the "New doctor note" status card on Home (redesign step 4). Notification bell (unread count, opens a sheet) and urgent button pinned top-right on every screen (DEC-124). In-app links that stand alone are page cards and sources are citation cards (DEC-125).
- **Patient, laptop (1024 px and up):** side bar with the same items; Log is a primary button at the top.
- **Doctor (FRONTEND_REDESIGN §8.1, §8.5, DEC-116):** side bar 240 px with a pill and a 2 px left marker on the active item, collapsible to 72 px on laptops; icons only on tablets (768-1023); on phones a menu button opens it as a left sheet. Top bar 56 px: patient search ("/" focuses it), theme switch (inside the user menu on phones), user menu. Content up to 1440 px. Patient list: table on tablets and laptops (48 px rows, sticky header, sortable, 25 per page, arrow keys + Enter), cards on phones; filters as removable chips, in a sheet on phones. Patient detail (§8.4, step 6b): header card with name, age, week, due date and source, unseen count and one badge per module; tab bar scrolls on phones with the open tab in view; every chart has a visible "View as table" switch (the table is always there for screen readers); on phones a form's main button sits in a sticky bottom bar (`StickyActions`).
- **Doctor shell (DEC-119, replaces the side bar above):** pill top bar (logo, patient search with "/", light/dark toggle, bell with the unseen count opening Needs attention in a sheet, user menu with the Light/Dark/System switch and Sign out); a glass stage holds the page and the page scrolls; laptops and tablets have an icon dock on the stage's left edge (name in a tooltip, kept for screen readers) and a labelled dock on its bottom edge; a pill slides to the open page (transform only, off with reduced motion). Phones: only the bottom dock, fixed, short labels, 44 px targets.

## 12. States
Loading, Empty, Error, Success, Disabled as defined in `docs/UX_FLOWS.md` §0.

## 13. Icons and imagery
- UI icons: **Lucide** (ISC licence), outline, 20px default (24px in patient nav).
- Size comparisons: **Microsoft Fluent Emoji** (MIT).
- Month illustrations: the owner-supplied doctor-approved set for the prototype and demo (DEC-108, overriding Journey §7.1 for these nine files only; licence or replace before public release); all credits in `docs/legal/CREDITS.md`.
- Every meaningful image has alt text; decorative images use `alt=""`.

## 14. Motion
Framer Motion (`motion` package) for gentle float, swipes and week transitions; Lottie only for decorative moments. Durations: fast 150 ms, base 200 ms, slow 300 ms; entering and moving elements ease out with `cubic-bezier(0.23, 1, 0.32, 1)`; animate `transform` and `opacity` only; hover styles only inside `@media (hover: hover)` (`FRONTEND_REDESIGN.md` §5.4). **Respect `prefers-reduced-motion`** and the in-app "Reduce motion" setting. No motion on L1 screens, and no heartbeat-like animation anywhere. Feedback (DEC-126): a 400 ms transform-only `.pulse` swell answers a confirm (urgent sign ticked, urgent Submit) with one 10 ms vibration (`haptic()`); a saved check-in with no warning signs (L0) shows the `.saved-mark` check that pops in with a fading ring; on L1 screens only a vibration on "I understand". A blocked or refused save scrolls the first field error to the middle and focuses it (`focusFirstError`). Rubber band (DEC-127): on touch phones that do not bounce natively, pulling past a scroll edge moves the content with the iOS resistance curve and springs back in 400 ms with the drawer ease; the browser's own stretch and pull-to-refresh are switched off there.

**In use (redesign step 7, DEC-117):**
- Sheets slide in from their edge (bottom on phones, right on laptops; the doctor menu from the left; the calendar day from the bottom): 300 ms, `--ease-drawer` `cubic-bezier(0.32, 0.72, 0, 1)`; the backdrop fades; closing is instant.
- Buttons and chips scale to 0.97 when pressed (150 ms ease-out); not when disabled.
- Patient tabs cross-fade (view transitions, 150 ms); not the Log or Urgent links; none in the doctor app (used many times a day).
- Patient Home cards rise in once per page load (8 px, 50 ms apart, 300 ms).
- Ring: month image float (4 px / 6 s, idle only), month fade 300 ms, "Back to today" marker on a short spring (stiffness 400, damping 40).
- Reduced motion: all of the above off; scrolling is instant.

## 15. Responsive design
Tailwind breakpoints: phone < 640px, small tablet 640–767px, tablet 768–1023px, laptop ≥ 1024px. Patient app designed at 375px first; doctor app at 1280px first, usable down to 375px (tables become cards). Layout details may change during build `[CONFIGURABLE]`, but must work at 375px and 1280px.

## 16. Accessibility (WCAG 2.1 AA target)
Semantic HTML; all interactive elements reachable and usable by keyboard; visible focus; labels on every input; colour never the only signal; minimum touch target 44×44px; language `lang="en"`; automated checks with axe in Playwright tests (`docs/TESTING.md`).

## 17. Component library
`shadcn/ui` components (built on Radix primitives, which handle keyboard and screen-reader behaviour), copied into `frontend/packages/ui` and styled with these tokens. Do not add other UI kits.
