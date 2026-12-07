# Product

<!-- impeccable:product-schema 1 -->

Scope: the Alovia **patient** web app only. The doctor app has its own look (DEC-119) and is out of scope here. Source of truth for requirements stays `docs/PRD.md` and `docs/modules/`; this file records product truth for design work and never overrides them.

## Platform

web

## Users

**Priya (primary):** a pregnant woman in India (Hyderabad/Telangana focus), smartphone user, reads English, 18 or older (DEC-023).
- Needs: know what stage she is at, what is typical now, and when to seek care; record symptoms; see her doctor's notes, appointments and shared results.
- Pain points: generic or alarming content; unclear when a symptom is urgent; scattered information.
- Usual situation (owner-confirmed 2026-12-07): often tired, phone in one hand, sometimes anxious (after a scan, or with a worrying symptom at night).

## Product Purpose

A pregnancy companion that tracks the pregnancy journey and symptoms, gives safe, sourced educational guidance, and connects the woman to her own doctor. Success: she can onboard and log a symptom in under 2 minutes, and knows immediately when to seek care.

## Positioning

Woman-centric: the patient's Pregnancy Journey is the home of the product, and it is clinically linked to her own doctor (doctor notes, shared results, doctor-reviewed genetic estimates). AI supports the doctor and never replaces them (human-in-the-loop).

## Operating Context

- Phone first (designed at 375 px), also used on laptops (1280 px); light and dark themes; installable to the home screen (PWA, nice to have).
- Signs in with Supabase; all data goes through the Alovia backend.
- Research prototype (academic capstone): synthetic/test data only, not for clinical use.

## Capabilities and Constraints

- Screens: Home (pregnancy ring, week, month card, size comparison), Calendar, Log (symptoms, PUQE-24), Visits/appointments, Genetic assessment and result, Doctor notes, Symptom history, Urgent help (always visible), Pregnancy-end flow, dates entry, legal pages, data deletion request.
- Red flags are rule-based (MCP card, L1/L2); urgent advice works offline.
- Never: diagnosis, treatment or dose advice; combined risk score; baby-sex prediction (PCPNDT Act); push notifications; payments; regional languages (English only).
- All medical text, sizes, thresholds and helpline numbers come only from specs, rule files or approved content. Placeholders such as "[Text pending doctor approval]" stay until the doctor approves the real text.
- Any new screen element, text or rule needs the owner's approval and a `docs/DECISIONS.md` entry first.

## Brand Commitments

- Name: Alovia.
- Lavender/violet is the binding accent for buttons and actions (PRD §10, owner-confirmed 2026-12-07 to be used for actions only).
- Patient and doctor apps have separate looks.

## Evidence on Hand

- Month illustrations in the patient app: must be licensed or replaced before any public release (DEC-108; `docs/illustration_review.md`).
- Committed phone and laptop screenshots: `frontend/e2e/snapshots.spec.ts-snapshots/patient-*`.
- None yet (do not invent): doctor-approved message texts, official helpline/emergency numbers, business/contact details for legal pages, testimonials or real-user data.

## Product Principles

1. Her journey is the home; clinical tools support it.
2. Safety before delight: urgent help is always reachable and never hidden by design.
3. Calm, sourced and honest; never alarming, never guessing.
4. Her own data looks different from educational content (D15).
5. Built for one tired, anxious hand on a phone.

## Accessibility & Inclusion

WCAG 2.1 AA on core screens (`docs/DESIGN_SYSTEM.md` §16); every colour pair is contrast-checked and recorded (§3.4); reduced motion turns animations off; 44 px minimum touch targets.
