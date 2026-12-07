import { expect, test, type Page } from '@playwright/test'

import {
  DOCTOR,
  journeyHome,
  MONTHS,
  PATIENT,
  signInAsDoctor,
  signInAsPatient,
  testAppointment,
} from './helpers'

// Step 8 harden: worst-case data never widens the page on a 375 px phone (synthetic name).
const LONG = 'Venkatalakshminarasimhaswamyreddygaripallisrinivasaraghavendraprasad'
const AT = '2026-11-19T05:00:00Z'
const ROW = {
  id: '00000000-0000-0000-0000-000000000001',
  name: LONG,
  linked: false,
  ga_weeks: 41,
  ga_days: 6,
  due_date: '2027-03-01',
  fetal: { predicted_class: 'Pathological', created_at: AT },
  maternal: { predicted_class: 'High', created_at: AT },
  genetic: { review_status: 'pending', priority: 'high', created_at: AT },
  symptom: { level: 'L1', created_at: AT },
  unseen_count: 1234,
  pregnancy_status: 'ended_not_specified',
  group: 1,
}
const fits = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0)

test.use({ viewport: { width: 375, height: 800 } })

test('doctor screens with a very long name and big counts stay within the screen', async ({
  page,
}) => {
  await signInAsDoctor(page)
  const json = (url: string, data: unknown) =>
    page.route(url, (r) => r.fulfill({ json: { data, error: null } }))
  await json('**/api/v1/doctor/patients', [ROW])
  await json(`**/api/v1/doctor/patients/${ROW.id}`, {
    ...ROW,
    age: 45,
    notes: LONG,
    due_date_source: 'clinician_confirmed',
    doctors: [],
    hba1c_note: false,
  })
  await json('**/api/v1/doctor/inbox', [
    {
      id: 'a',
      patient_id: ROW.id,
      patient_name: LONG,
      type: 'chat_urgent',
      ref_table: null,
      ref_id: null,
      created_at: AT,
      seen_at: null,
      seen_by_name: null,
    },
  ])
  for (const path of ['/home', '/patients', `/patients/${ROW.id}`]) {
    await page.goto(`${DOCTOR}${path}`)
    await expect(page.getByText(LONG).first()).toBeVisible()
    await fits(page)
  }
})

test('patient screens with a very long appointment title stay within the screen', async ({
  page,
}) => {
  await signInAsPatient(page)
  const home = journeyHome({
    state: 'active',
    dates: { due_date: '2027-03-01', lmp_date: '2026-05-25', due_date_source: 'lmp_estimate' },
    pregnancy: {
      completed_weeks: 24,
      days: 3,
      days_to_go: 104,
      content_week: 24,
      trimester: 2,
      month: 6,
      is_estimate: true,
    },
    months: MONTHS,
    next_appointment: testAppointment({ title: `${LONG} ${LONG}` }),
  })
  await page.route('**/api/v1/patient/journey/home', (r) =>
    r.fulfill({ json: { data: home, error: null } }),
  )
  await page.route('**/api/v1/patient/appointments', (r) =>
    r.fulfill({
      json: { data: { upcoming: [testAppointment({ title: LONG })], past: [] }, error: null },
    }),
  )
  for (const path of ['/home', '/appointments']) {
    await page.goto(`${PATIENT}${path}`)
    await expect(page.getByText(LONG).first()).toBeVisible()
    await fits(page)
  }
})

// /break-ui (2026-12-07): realistic worst cases on a 320 px phone. Limits: doctor note 2000,
// results message 1000, names 100 (backend dashboard/schemas.py).
const DOCTOR_NAME =
  'Dr. Venkata Lakshmi Narasimha Swamy Reddy Garipalli Srinivasa Raghavendra Prasad'
const LONG_TEXT = `Confirm here: https://maternity-hospital.telangana.example.gov.in/appointments/confirm?reference=AB12CD34EF56GH78IJ90KL12MN34 or write to bartholomew.fitzgerald@northwind-industries-holdings.example.com. ${'Keep a record of how often the baby moves each day. '.repeat(30)}`

test('320 px phone: long doctor names, full nav labels, no dangling separator', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await signInAsPatient(page)
  const json = (url: string, data: unknown) =>
    page.route(url, (r) => r.fulfill({ json: { data, error: null } }))
  await json(
    '**/api/v1/patient/journey/home',
    journeyHome({
      state: 'active',
      dates: { due_date: '2027-02-08', lmp_date: '2026-05-04', due_date_source: 'lmp_estimate' },
      pregnancy: {
        completed_weeks: 28,
        days: 1,
        days_to_go: 83,
        content_week: 28,
        trimester: 3,
        month: 7,
        is_estimate: true,
      },
      months: MONTHS,
    }),
  )
  await json('**/api/v1/patient/doctor-notes', [
    {
      id: 'n1',
      body: LONG_TEXT.slice(0, 2000),
      doctor_name: DOCTOR_NAME,
      created_on: '2026-11-17',
      related_ref: null,
    },
  ])
  await json('**/api/v1/patient/results', [
    {
      id: '11111111-1111-1111-1111-111111111111',
      result_type: 'fetal',
      result_date: '2026-11-15T00:00:00Z',
      shared_at: '2026-11-16T00:00:00Z',
      template_text: null,
      doctor_message: LONG_TEXT.slice(0, 1000),
      doctor_name: DOCTOR_NAME,
    },
  ])

  await page.goto(`${PATIENT}/home`)
  await expect(page.getByText('83 days to go')).toBeVisible()
  await fits(page)
  // §7.4: every bottom-bar label shows in full
  for (const label of await page.getByRole('navigation', { name: 'Main' }).getByRole('link').all())
    expect(
      await label.evaluate((a) => {
        const span = a.querySelector('span:last-child') as HTMLElement
        return span.scrollWidth <= span.clientWidth
      }),
    ).toBe(true)
  // "83 days to go" and the due date sit on separate lines on phones, so no "·" ends a line
  const [togo, due] = await Promise.all([
    page.getByText('83 days to go').boundingBox(),
    page.getByText(/^Due date:/).boundingBox(),
  ])
  if (!togo || !due) throw new Error('home summary not found')
  expect(due.y).toBeGreaterThan(togo.y)

  for (const path of ['/doctor-notes', '/results']) {
    await page.goto(`${PATIENT}${path}`)
    await expect(page.getByText(/Garipalli/).first()).toBeVisible()
    await fits(page)
    // the stethoscope icon keeps its 16 px size beside a three-line name
    const icon = await page.locator('main svg.lucide-stethoscope').first().boundingBox()
    expect(icon?.width).toBe(16)
  }
})
