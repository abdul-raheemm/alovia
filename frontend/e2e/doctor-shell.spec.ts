import { expect, test, type Page } from '@playwright/test'

import { DOCTOR, expectNoA11yViolations, signInAsDoctor } from './helpers'

// FRONTEND_REDESIGN §8.1, §8.3, §8.5 (step 6a). Mocked API, synthetic names only.
function row(i: number, over: Record<string, unknown> = {}) {
  return {
    id: `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`,
    name: `Test Patient ${String(i).padStart(2, '0')}`,
    linked: true,
    ga_weeks: 10 + (i % 20),
    ga_days: 0,
    due_date: null,
    fetal: null,
    maternal: null,
    genetic: null,
    symptom: null,
    unseen_count: 0,
    pregnancy_status: 'active',
    group: 4,
    ...over,
  }
}
const MANY = Array.from({ length: 30 }, (_, i) => row(i + 1))

async function setUp(page: Page, patients: unknown[] = MANY) {
  await signInAsDoctor(page)
  await page.route('**/api/v1/doctor/patients', (r) =>
    r.fulfill({ json: { data: patients, error: null } }),
  )
}
const width = (page: Page) => page.viewportSize()?.width ?? 0

// DEC-119 glass shell: top pill, glass stage, icon dock on the stage's left edge, labelled dock on
// its bottom edge, a pill that slides to the open page.
test('laptop: both docks, the pill sits under the open page and follows it', async ({ page }) => {
  test.skip(width(page) < 1024, 'laptop layout only')
  await setUp(page)
  await page.goto(`${DOCTOR}/home`)
  const side = page.getByRole('navigation', { name: 'Shortcuts' })
  const main = page.getByRole('navigation', { name: 'Main' })
  await expect(side).toBeVisible()
  await expect(main.getByText('Genetic review')).toBeVisible() // labels shown on laptops
  const home = main.getByRole('link', { name: 'Home' })
  await expect(home).toHaveAttribute('aria-current', 'page')
  const pill = main.locator('.dock-indicator')
  await expect(pill).toHaveAttribute('data-ready', 'true')
  const under = async (link: typeof home) => {
    const [p, l] = [await pill.boundingBox(), await link.boundingBox()]
    // the dock is centred with a half-pixel offset: compare within a pixel
    return Math.abs((p?.x ?? -10) - (l?.x ?? 10)) < 1
  }
  await expect.poll(() => under(home)).toBe(true)
  const patients = side.getByRole('link', { name: 'Patients' })
  await patients.hover()
  await expect(side.getByText('Patients', { exact: true }).last()).toBeVisible() // tooltip
  await patients.click()
  await expect(page).toHaveURL(`${DOCTOR}/patients`)
  await expect(main.getByRole('link', { name: 'Patients' })).toHaveAttribute('aria-current', 'page')
  await expect.poll(() => under(main.getByRole('link', { name: 'Patients' }))).toBe(true)
  await expectNoA11yViolations(page)
})

test('tablet: the left dock shows icons only, names kept for screen readers', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 })
  await setUp(page)
  await page.goto(`${DOCTOR}/home`)
  const side = page.getByRole('navigation', { name: 'Shortcuts' })
  expect(Math.round((await side.boundingBox())?.width ?? 0)).toBeLessThan(64)
  await expect(side.getByRole('link', { name: 'Patients' })).toBeVisible()
})

test('phone: only the bottom dock, fixed on screen, with short labels', async ({ page }) => {
  test.skip(width(page) >= 768, 'phone layout only')
  await setUp(page)
  await page.goto(`${DOCTOR}/home`)
  await expect(page.getByRole('navigation', { name: 'Shortcuts' })).toBeHidden()
  const main = page.getByRole('navigation', { name: 'Main' })
  const box = await main.boundingBox()
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(812)
  const genetic = main.getByRole('link', { name: 'Genetic review' }) // short label "Genetic"
  await expect(genetic).toContainText('Genetic')
  expect((await genetic.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  await expectNoA11yViolations(page)
  await main.getByRole('link', { name: 'Patients' }).click()
  await expect(page).toHaveURL(`${DOCTOR}/patients`)
})

test('the bell names the unseen count and opens the inbox; a patient link closes it', async ({
  page,
}) => {
  await setUp(page)
  await page.route('**/api/v1/doctor/inbox*', (r) =>
    r.fulfill({
      json: {
        data: [
          {
            id: 'bbbbbbbb-0000-0000-0000-000000000001',
            patient_id: row(1).id,
            patient_name: 'Test Patient 01',
            type: 'symptom_l1',
            ref_table: 'symptom_checkins',
            ref_id: 'cccccccc-0000-0000-0000-000000000001',
            created_at: '2026-11-19T05:00:00Z',
            seen_by_name: null,
            seen_at: null,
          },
        ],
        error: null,
      },
    }),
  )
  await page.goto(`${DOCTOR}/patients`)
  await page.getByRole('button', { name: 'Needs attention, 1 unseen' }).click()
  const sheet = page.getByRole('dialog', { name: 'Needs attention' })
  await expect(sheet.getByText('Symptom check-in: level L1')).toBeVisible()
  await expectNoA11yViolations(page)
  await sheet.getByRole('link', { name: 'Test Patient 01' }).click()
  await expect(page).toHaveURL(new RegExp(`/patients/${row(1).id}`))
  await expect(sheet).toBeHidden()
})

test('"/" focuses the patient search; Enter opens the filtered list', async ({ page }) => {
  await setUp(page)
  await page.goto(`${DOCTOR}/home`)
  await page.getByRole('heading', { level: 1, name: 'Home' }).click() // focus outside a field
  await page.keyboard.press('/')
  const search = page.getByRole('searchbox', { name: 'Search patients' })
  await expect(search).toBeFocused()
  await search.fill('Patient 07')
  await search.press('Enter')
  await expect(page).toHaveURL(`${DOCTOR}/patients?q=Patient%2007`)
  await expect(page.getByText('1 of 30 patients')).toBeVisible()
})

test('user menu shows the name and role with Sign out', async ({ page }) => {
  await setUp(page)
  await page.goto(`${DOCTOR}/home`)
  await page.locator('header summary').click()
  await expect(page.getByText('doctor', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
})

test('patient table: sort, 25 per page, arrow keys and Enter open a patient', async ({ page }) => {
  test.skip(width(page) < 768, 'table layout only')
  await setUp(page)
  await page.goto(`${DOCTOR}/patients`)
  const table = page.getByRole('region', { name: 'Patient list' })
  const rows = table.getByRole('row')
  await expect(rows).toHaveCount(26) // header + 25
  await expect(page.getByText('Page 1 of 2')).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(rows).toHaveCount(6) // header + 5
  await page.getByRole('button', { name: 'Previous' }).click()

  await table.getByRole('button', { name: 'Patient' }).click() // A to Z
  await table.getByRole('button', { name: 'Patient' }).click() // Z to A
  await expect(table.getByRole('columnheader', { name: 'Patient' })).toHaveAttribute(
    'aria-sort',
    'descending',
  )
  await expect(rows.nth(1)).toContainText('Test Patient 30')

  await rows.nth(1).focus()
  await page.keyboard.press('ArrowDown')
  await expect(rows.nth(2)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(`${DOCTOR}/patients/${row(29).id}`)
})

test('phone: patients are cards with name, week, badges and a chevron', async ({ page }) => {
  test.skip(width(page) >= 768, 'phone layout only')
  await setUp(page, [
    row(1, { symptom: { level: 'L1', created_at: '2026-11-19T05:00:00Z' }, unseen_count: 2 }),
    row(2),
  ])
  await page.goto(`${DOCTOR}/patients`)
  const cards = page.getByRole('list', { name: 'Patient list' }).getByRole('listitem')
  await expect(cards).toHaveCount(2)
  await expect(cards.first()).toContainText('Test Patient 01')
  await expect(cards.first()).toContainText('11w 0d · 2 unseen')
  await expect(cards.first()).toContainText('L1')
  const box = await cards.first().getByRole('link').boundingBox()
  expect(box?.height).toBeGreaterThanOrEqual(44)
  const wide = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(wide).toBeLessThanOrEqual(width(page))
  await expectNoA11yViolations(page)
})
