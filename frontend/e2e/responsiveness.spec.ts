import { expect, test, type Page } from '@playwright/test'

import { journeyHome, MONTHS, PATIENT, signInAsPatient } from './helpers'

// DEC-128 (Doherty threshold): with every API answer held back 1 s, each action still shows a
// visible response within 400 ms. Mocked API, test strings only.
const SLOW = 1000
const LIMIT = 400
const HOME = journeyHome({
  state: 'active',
  dates: { due_date: '2027-02-08', lmp_date: '2026-05-04', due_date_source: 'lmp_estimate' },
  pregnancy: {
    completed_weeks: 24,
    days: 1,
    days_to_go: 110,
    content_week: 24,
    trimester: 2,
    month: 6,
    is_estimate: true,
  },
  months: MONTHS,
})
const VOCABULARY = {
  logging_open: true,
  pregnancy_week: 24,
  severities: { mild: 'Mild' },
  durations: { under_1_hour: 'Under 1 hour' },
  labour_durations: {},
  body_areas: {},
  common: [
    { id: 'headache', label: 'Headache', puqe: false, flags: {}, severity: true, duration: true },
  ],
  warning: [{ id: 'fits', label: 'Fits / convulsions', labour_duration: false }],
  puqe_questions: [],
  puqe_source: {
    publisher: 'P',
    title: 'T',
    url: 'https://example.test',
    date_accessed: '2026-11-18',
  },
  puqe_bands: [],
  draft_ttl_minutes: 30,
}
const RESULT = {
  checkin_id: '88888888-8888-8888-8888-888888888888',
  created_at: '2026-11-18T05:00:00Z',
  pregnancy_week: 24,
  red_flag_level: 'L0',
  matched_rules: [],
  message_keys: ['msg_level0_logged'],
}

async function setUp(page: Page) {
  await signInAsPatient(page)
  const slow = (data: unknown) => async (r: { fulfill: (o: object) => Promise<void> }) => {
    await new Promise((done) => setTimeout(done, SLOW))
    await r.fulfill({ json: { data, error: null } })
  }
  let notes = [
    { id: 'n1', type: 'new_week', target_ref: '24', created_at: '2026-11-17T04:30:00Z' },
    { id: 'n2', type: 'new_month', target_ref: '6', created_at: '2026-11-17T04:30:00Z' },
  ]
  await page.route('**/api/v1/patient/journey/home', slow(HOME))
  await page.route('**/api/v1/patient/symptoms/vocabulary', slow(VOCABULARY))
  await page.route('**/api/v1/patient/symptoms/checkins', slow(RESULT))
  await page.route('**/api/v1/patient/notifications', (r) => slow(notes)(r))
  await page.route('**/api/v1/patient/notifications/*/*', (r) => {
    const id = new URL(r.request().url()).pathname.split('/').at(-2)
    notes = notes.filter((n) => n.id !== id)
    return slow(null)(r)
  })
}

/** Milliseconds from the tap reaching the page (pointerdown) until the first drawn frame in
 * which `seen` holds. Both moments are taken inside the page, so Playwright's own work before
 * and after the click is not counted. A tap that never reaches the page times out (fails). */
async function timeTo(page: Page, tap: () => Promise<void>, seen: string): Promise<number> {
  await page.evaluate((check) => {
    const w = window as unknown as { t0: number; t1: number }
    w.t0 = Infinity
    w.t1 = Infinity
    document.addEventListener('pointerdown', () => (w.t0 = performance.now()), {
      capture: true,
      once: true,
    })
    const test = new Function(`return ${check}`) as () => boolean
    const frame = () => {
      if (Number.isFinite(w.t0) && test()) w.t1 = performance.now()
      else requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }, seen)
  await tap()
  const handle = await page.waitForFunction(
    () => {
      const { t0, t1 } = window as unknown as { t0: number; t1: number }
      return Number.isFinite(t1) ? t1 - t0 : null
    },
    undefined,
    { timeout: 5000 },
  )
  return (await handle.jsonValue()) as number
}

test('every action answers within 400 ms while the server is slow', async ({ page }) => {
  await setUp(page)
  await page.goto(`${PATIENT}/home`)
  await expect(page.getByRole('heading', { name: '24 weeks, 1 day pregnant' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Notifications, 2 unread' })).toBeVisible()

  const times: Record<string, number> = {}
  times['bell opens'] = await timeTo(
    page,
    () => page.getByRole('button', { name: /Notifications/ }).click(),
    `!!document.querySelector('dialog[open]')`,
  )
  times['dismiss removes the item'] = await timeTo(
    page,
    () => page.getByRole('button', { name: 'Dismiss: Week 24 has started' }).click(),
    `!document.querySelector('[aria-label="Dismiss: Week 24 has started"]')`,
  )
  await page.getByRole('button', { name: 'Close' }).click()

  times['Log opens'] = await timeTo(
    page,
    () => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Log' }).click(),
    `!!document.querySelector('dialog[open]')`,
  )
  await page.getByRole('checkbox', { name: 'Headache' }).check()
  await page.getByRole('radio', { name: 'Mild' }).check()
  await page.getByRole('radio', { name: 'Under 1 hour' }).check()
  times['Save shows busy'] = await timeTo(
    page,
    () => page.getByRole('button', { name: 'Save check-in' }).click(),
    `!!document.querySelector('button[aria-busy="true"]')`,
  )
  await expect(page.getByRole('heading', { name: 'Saved' })).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()

  await page.getByRole('link', { name: 'Urgent' }).click()
  await page.getByRole('checkbox', { name: 'Fits / convulsions' }).check()
  times['urgent Submit shows busy'] = await timeTo(
    page,
    () => page.getByRole('button', { name: 'Submit' }).click(),
    `!!document.querySelector('button[aria-busy="true"]')`,
  )

  for (const [action, ms] of Object.entries(times)) {
    expect(ms, `${action}: ${Math.round(ms)} ms`).toBeLessThan(LIMIT)
  }
})
