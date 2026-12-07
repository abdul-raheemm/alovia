import { expect, test, type Page } from '@playwright/test'

import { journeyHome, MONTHS, PATIENT, signInAsPatient } from './helpers'

// DEC-126 (saved pulse, haptics, jump to the missing field) and DEC-127 (rubber band).
// Mocked API, test strings only.
const WARNING = Array.from({ length: 12 }, (_, i) => ({
  id: `sign_${i}`,
  label: `Test warning sign ${i + 1}`,
  labour_duration: false,
}))
const VOCABULARY = {
  logging_open: true,
  pregnancy_week: 24,
  severities: { mild: 'Mild', moderate: 'Moderate', severe: 'Severe' },
  durations: { under_1_hour: 'Under 1 hour' },
  labour_durations: {},
  body_areas: {},
  common: [
    { id: 'headache', label: 'Headache', puqe: false, flags: {}, severity: true, duration: true },
  ],
  warning: WARNING,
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
const result = (level: string, keys: string[]) => ({
  checkin_id: '88888888-8888-8888-8888-888888888888',
  created_at: '2026-11-18T05:00:00Z',
  pregnancy_week: 24,
  red_flag_level: level,
  matched_rules: [],
  message_keys: keys,
})

async function setUp(page: Page, level: string, keys: string[]) {
  // count vibrations instead of buzzing
  await page.addInitScript(() => {
    ;(window as unknown as { buzz: number }).buzz = 0
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: () => {
        ;(window as unknown as { buzz: number }).buzz += 1
        return true
      },
    })
  })
  await signInAsPatient(page)
  await page.route('**/api/v1/patient/journey/home', (r) =>
    r.fulfill({ json: { data: HOME, error: null } }),
  )
  await page.route('**/api/v1/patient/symptoms/vocabulary', (r) =>
    r.fulfill({ json: { data: VOCABULARY, error: null } }),
  )
  await page.route('**/api/v1/patient/symptoms/checkins', (r) =>
    r.fulfill({ status: 201, json: { data: result(level, keys), error: null } }),
  )
}
const buzzes = (page: Page) => page.evaluate(() => (window as unknown as { buzz: number }).buzz)

test('a blocked save brings the missing field into view and focuses it; L0 save pulses once', async ({
  page,
}) => {
  await setUp(page, 'L0', ['msg_level0_logged'])
  await page.goto(`${PATIENT}/log`)
  const sheet = page.getByRole('dialog', { name: 'Log symptoms' })
  await sheet.getByRole('checkbox', { name: 'Headache' }).check()
  // scroll back to the top so the details are out of sight, as when she checks from the top
  await sheet
    .getByRole('checkbox', { name: 'Test warning sign 1', exact: true })
    .scrollIntoViewIfNeeded()
  const mild = sheet.getByRole('radio', { name: 'Mild' })
  await expect(mild).not.toBeInViewport()

  await sheet.getByRole('button', { name: 'Save check-in' }).click()
  await expect(mild).toBeFocused()
  await expect(mild).toBeInViewport()
  expect(await buzzes(page)).toBe(0)

  await mild.check()
  await sheet.getByRole('radio', { name: 'Under 1 hour' }).check()
  await sheet.getByRole('button', { name: 'Save check-in' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Saved' })).toBeVisible()
  await expect(page.locator('.saved-mark')).toHaveCount(1)
  expect(await buzzes(page)).toBe(1)
})

test('L1 advice: no saved mark and no vibration until Done; urgent rows and Submit answer at once', async ({
  page,
}) => {
  await setUp(page, 'L1', ['msg_level1_go_now'])
  await page.goto(`${PATIENT}/urgent`)
  await page.getByRole('button', { name: 'Submit' }).click()
  // nothing chosen: the message is brought into view
  await expect(page.getByText('Choose at least one warning sign.')).toBeInViewport()

  await page.getByRole('checkbox', { name: 'Test warning sign 2' }).check()
  expect(await buzzes(page)).toBe(1)
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByRole('heading', { name: 'Go to hospital now' })).toBeVisible()
  expect(await buzzes(page)).toBe(2)
  await expect(page.locator('.saved-mark')).toHaveCount(0)

  await page.getByRole('button', { name: 'I understand' }).click()
  await expect(page).toHaveURL(`${PATIENT}/home`)
  expect(await buzzes(page)).toBe(3)
})

test.describe('rubber band on a touch phone', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('pulling down at the top moves the page with resistance and springs back', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'phone-light', 'touch phones only')
    await setUp(page, 'L0', [])
    await page.goto(`${PATIENT}/home`)
    await expect(page.getByRole('heading', { name: '24 weeks, 1 day pregnant' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-rubber', '')
    const cdp = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y: number) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: 180, y }],
      })
    // below the ring, which handles its own touch (the rubber band leaves those alone)
    await touch('touchStart', 560)
    for (const y of [580, 620, 680, 760]) await touch('touchMove', y)
    const moved = await page
      .locator('main')
      .evaluate((m) => new DOMMatrix(getComputedStyle(m).transform).m42)
    expect(moved).toBeGreaterThan(10)
    expect(moved).toBeLessThan(200) // less than the 200 px pull
    await touch('touchEnd', 760)
    await expect
      .poll(() =>
        page.locator('main').evaluate((m) => new DOMMatrix(getComputedStyle(m).transform).m42),
      )
      .toBe(0)
  })
})
