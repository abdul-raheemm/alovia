import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/** DEC-119 glass layer: text on a translucent surface must still reach WCAG 2.1 AA (4.5:1) over
 * every backdrop stop, in both themes. Reads the real CSS, so a changed value is checked too. */
const GLASS = readFileSync(resolve(__dirname, '../index.css'), 'utf-8')
const TOKENS = readFileSync(
  resolve(__dirname, '../../../../packages/ui/src/styles/tokens.css'),
  'utf-8',
)

function block(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(`\n${selector} {`)
  if (start < 0) throw new Error(`no block ${selector}`)
  const body = css.slice(start, css.indexOf('\n}', start + 1))
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1] ?? '', m[2] ?? '']),
  )
}

type Rgba = [number, number, number, number]
function parse(value: string | undefined): Rgba {
  if (!value) throw new Error('colour not set')
  const hex = /^#([0-9a-f]{6})$/i.exec(value.trim())?.[1]
  if (hex) return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(1) as Rgba
  const rgb = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(value.trim())
  if (!rgb) throw new Error(`cannot parse ${value}`)
  return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), Number(rgb[4])]
}
function over([r, g, b, a]: Rgba, [ur, ug, ub]: Rgba): Rgba {
  return [r * a + ur * (1 - a), g * a + ug * (1 - a), b * a + ub * (1 - a), 1]
}

function luminance([r, g, b]: Rgba): number {
  const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
function ratio(a: Rgba, b: Rgba): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

const TEXT = [
  '--color-text',
  '--color-muted',
  '--color-primary',
  '--color-urgent',
  '--color-caution',
]

describe('glass contrast (DEC-119)', () => {
  for (const dark of [false, true]) {
    const glass = {
      ...block(GLASS, "[data-app='doctor']"),
      ...(dark ? block(GLASS, "[data-app='doctor'][data-theme='dark']") : {}),
    }
    const tokens = {
      ...block(TOKENS, '@theme'),
      ...block(TOKENS, "[data-app='doctor']"),
      ...(dark ? block(TOKENS, "[data-theme='dark']") : {}),
      ...(dark ? block(TOKENS, "[data-app='doctor'][data-theme='dark']") : {}),
    }
    it(`${dark ? 'dark' : 'light'}: text reaches 4.5:1 on rail, stage and card (with and without gloss) over every stop`, () => {
      const stops = ['--glass-bg-base', '--glass-bg-a', '--glass-bg-b']
      expect(stops.every((s) => glass[s])).toBe(true)
      for (const stop of stops) {
        const backdrop = parse(glass[stop])
        const stage = over(parse(glass['--glass-stage']), backdrop)
        const surfaces = {
          rail: over(parse(glass['--glass-rail']), backdrop),
          stage,
          card: over(parse(glass['--glass-card']), stage),
          // the sign-in box sits straight on the backdrop
          'card on backdrop': over(parse(glass['--glass-card']), backdrop),
        }
        // the light sweep (gloss) lies on top of each surface at its strongest point
        const gloss = parse(glass['--glass-gloss'])
        const withGloss = Object.entries(surfaces).flatMap(([name, surface]) => [
          [name, surface] as const,
          [`${name} + gloss`, over(gloss, surface)] as const,
        ])
        for (const [name, surface] of withGloss) {
          for (const fg of TEXT) {
            expect(
              ratio(parse(tokens[fg]), surface),
              `${fg} on ${name} over ${stop}`,
            ).toBeGreaterThanOrEqual(4.5)
          }
        }
      }
    })
  }
})
