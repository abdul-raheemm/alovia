import { afterEach, describe, expect, it, vi } from 'vitest'

import { focusFirstError, haptic } from './feedback'
import { rubber } from './rubberBand'

describe('rubber (DEC-127)', () => {
  it('moves less than the pull, ever less, and never past the area size', () => {
    expect(rubber(0, 800)).toBe(0)
    const small = rubber(50, 800)
    const big = rubber(400, 800)
    expect(small).toBeGreaterThan(0)
    expect(small).toBeLessThan(50)
    expect(big - small).toBeLessThan(400 - 50)
    expect(rubber(100_000, 800)).toBeLessThan(800)
  })

  it('keeps the direction and is symmetric', () => {
    expect(rubber(-120, 600)).toBeCloseTo(-rubber(120, 600))
  })
})

describe('focusFirstError (DEC-126)', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('scrolls the first error into view and focuses its control', () => {
    document.body.innerHTML = `
      <form>
        <fieldset aria-describedby="a-error"><input type="radio" name="a" id="a1" /></fieldset>
        <p id="a-error" data-field-error>Please fill this in.</p>
        <fieldset aria-describedby="b-error"><input type="radio" name="b" /></fieldset>
        <p id="b-error" data-field-error>Please fill this in.</p>
      </form>`
    const fieldset = document.querySelector('fieldset') as HTMLElement
    fieldset.scrollIntoView = vi.fn()
    focusFirstError(document.querySelector('form'))
    expect(fieldset.scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ block: 'center' }),
    )
    expect(document.activeElement?.id).toBe('a1')
  })

  it('does nothing without an error', () => {
    document.body.innerHTML = '<form><input id="x" /></form>'
    focusFirstError(document.querySelector('form'))
    expect(document.activeElement).toBe(document.body)
  })
})

describe('haptic', () => {
  it('vibrates once where supported', () => {
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
    haptic()
    expect(vibrate).toHaveBeenCalledWith(10)
  })
})
