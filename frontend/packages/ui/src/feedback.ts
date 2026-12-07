/** Small feedback helpers shared by both apps (DEC-126). None of them run with reduced motion,
 * except the jump to an error, which then jumps without scrolling smoothly. */

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** One short vibration where the phone supports it (FRONTEND_REDESIGN §7.2 haptics rule). */
export function haptic(ms = 10): void {
  if (!reducedMotion() && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(ms)
  }
}

/** Plays the `.pulse` animation (base.css) once on an element, restarting it if it is running. */
export function pulse(el: Element | null | undefined): void {
  if (!el || reducedMotion()) return
  el.classList.remove('pulse')
  // reading layout restarts the CSS animation when the class comes back
  void (el as HTMLElement).offsetWidth
  el.classList.add('pulse')
  el.addEventListener('animationend', () => el.classList.remove('pulse'), { once: true })
}

/** Scrolls the first field error inside `root` to the middle of its scroll area and puts focus
 * on its control, so she sees what stops the save (DEC-126). Errors are `FieldError`s
 * (`data-field-error`); the control is the element that lists the error in aria-describedby. */
export function focusFirstError(root: ParentNode | null | undefined): void {
  const error = root?.querySelector<HTMLElement>('[data-field-error]')
  if (!root || !error) return
  const owner =
    (error.id &&
      root.querySelector<HTMLElement>(`[aria-describedby~="${CSS.escape(error.id)}"]`)) ||
    error
  const control = owner.matches('input, select, textarea, button')
    ? owner
    : owner.querySelector<HTMLElement>('input:checked, input, select, textarea, button')
  owner.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
  control?.focus({ preventScroll: true })
}
