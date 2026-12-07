# Design

> **This file is a pointer, not a design system.** The single source of truth for colours, type,
> spacing, radius, shadows, components, motion and accessibility is
> [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md). The redesign brief, with the owner's latest
> decisions, is [`docs/FRONTEND_REDESIGN.md`](docs/FRONTEND_REDESIGN.md).
>
> Rules for every design skill (Impeccable `init` / `document` / `extract`, Emil `/learn-taste`,
> taste, unslop, 21st.dev):
> - **Never write a palette, font list or token table here.** Change `docs/DESIGN_SYSTEM.md`
>   instead, after the owner approves, and add a line to `docs/DECISIONS.md`.
> - Precedence: safety and wording rules in the specs and `CLAUDE.md`, then
>   `docs/FRONTEND_REDESIGN.md`, then `docs/DESIGN_SYSTEM.md`, then any skill.
> - One root `DESIGN.md` only (`FRONTEND_REDESIGN.md` section 3.3).

## Learned rules

Short rules learned while building and reviewing screens (taste and craft notes only; never
colour values or new tokens). Each line: the rule, why, and the date.

### Color

- **Every redesign, concept, mock or new direction, in either app, uses only the existing tokens in
  `docs/DESIGN_SYSTEM.md` §3 (patient: lavender `primary`, plum text, `arc-1` to `arc-3`, peach
  `accent`). Never propose a new palette, not even in a concept round; a new look comes from form,
  line, layout and motion built on those tokens. Components never write a colour literal (hex,
  `rgb()`, `hsl()`, `oklch()`); ESLint enforces that in `.ts`/`.tsx`.**
  Why: a new palette "does not suit such apps"; take the original colours "to be inspired from".
  <!-- 2026-12-07: "the first option concept is good but does not match the original colors i had for the product you can take the original colors to be inspired from not make a whole new color pallete that does not suit such apps" -->

