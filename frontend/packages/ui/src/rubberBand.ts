/** Rubber band at scroll edges (DEC-127): pulling past the top or bottom of the page, a sheet or
 * any scroll area (or past either end of a sideways strip) moves its content with growing
 * resistance, and it springs back on release. Touch only; off with reduced motion and on iPhone
 * and iPad, which already bounce natively. Installed once per app (main.tsx). */

/** How far the content moves for a pull of `distance` px in an area `size` px long: the iOS
 * curve, which gives ever less movement and never more than `size`. */
export function rubber(distance: number, size: number, c = 0.55): number {
  if (size <= 0 || distance === 0) return 0
  const d = Math.abs(distance)
  return Math.sign(distance) * (1 - 1 / ((d * c) / size + 1)) * size
}

const bouncesNatively = () =>
  /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

type Axis = 'x' | 'y'

const scrolls = (el: Element, axis: Axis) => {
  const style = getComputedStyle(el)
  const overflow = axis === 'y' ? style.overflowY : style.overflowX
  if (overflow !== 'auto' && overflow !== 'scroll') return false
  return axis === 'y' ? el.scrollHeight > el.clientHeight : el.scrollWidth > el.clientWidth
}

/** The area the gesture scrolls and the element to move: the nearest scrollable ancestor, else
 * (vertical only) the page, moving its <main>. Inside an open sheet the page is never moved. */
function areaFor(target: Element, axis: Axis): { area: Element; moved: HTMLElement } | null {
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    if (el instanceof HTMLElement && scrolls(el, axis)) return { area: el, moved: el }
    if (el.tagName === 'DIALOG') return null
  }
  if (axis === 'x') return null
  const moved = document.querySelector('main') ?? document.getElementById('root')
  const area = document.scrollingElement
  return moved && area ? { area, moved } : null
}

/** How far past an edge the area already is for a pull of `delta` (+ = toward the start). */
function atEdge(area: Element, axis: Axis, delta: number): boolean {
  const pos = axis === 'y' ? area.scrollTop : area.scrollLeft
  const max =
    axis === 'y' ? area.scrollHeight - area.clientHeight : area.scrollWidth - area.clientWidth
  return delta > 0 ? pos <= 0 : pos >= max - 1
}

export function installRubberBand(): () => void {
  if (
    typeof window === 'undefined' ||
    !matchMedia('(pointer: coarse)').matches || // phones and tablets only, never a mouse
    bouncesNatively() ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return () => {}
  }
  // the browser's own stretch and pull-to-refresh step aside for this one (DEC-127)
  document.documentElement.dataset.rubber = ''

  let start: { x: number; y: number; target: Element } | null = null
  let axis: Axis | null = null
  let area: { area: Element; moved: HTMLElement } | null = null
  let edgeFrom: number | null = null
  let offset = 0

  const reset = () => {
    start = null
    axis = null
    area = null
    edgeFrom = null
    offset = 0
  }

  const onStart = (e: TouchEvent) => {
    // one finger only; a control that handles its own drag (the ring marker) cancels the touch
    if (e.touches.length !== 1 || e.defaultPrevented || !(e.target instanceof Element)) {
      return reset()
    }
    const t = e.touches[0] as Touch
    reset()
    start = { x: t.clientX, y: t.clientY, target: e.target }
  }

  const onMove = (e: TouchEvent) => {
    if (!start || e.touches.length !== 1) return
    const t = e.touches[0] as Touch
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    if (!axis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
      axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x'
      area = areaFor(start.target, axis)
    }
    if (!area) return
    const finger = axis === 'y' ? t.clientY : t.clientX
    const delta = axis === 'y' ? dy : dx
    if (edgeFrom === null) {
      if (!atEdge(area.area, axis, delta)) return
      edgeFrom = finger
    }
    const past = finger - edgeFrom
    if (past === 0) return // just reached the edge
    // pulling back the other way hands the gesture back to normal scrolling
    if (Math.sign(past) !== Math.sign(delta)) {
      offset = 0
      area.moved.style.transform = ''
      edgeFrom = null
      return
    }
    const size = axis === 'y' ? area.moved.clientHeight : area.moved.clientWidth
    offset = rubber(past, Math.min(size, axis === 'y' ? window.innerHeight : window.innerWidth))
    area.moved.style.transition = 'none'
    area.moved.style.transform =
      axis === 'y' ? `translate3d(0, ${offset}px, 0)` : `translate3d(${offset}px, 0, 0)`
  }

  const onEnd = () => {
    const moved = area?.moved
    if (moved && offset !== 0) {
      moved.style.transition = 'transform 400ms var(--ease-drawer)'
      moved.style.transform = ''
      moved.addEventListener(
        'transitionend',
        () => {
          moved.style.transition = ''
        },
        { once: true },
      )
    }
    reset()
  }

  document.addEventListener('touchstart', onStart, { passive: true })
  document.addEventListener('touchmove', onMove, { passive: true })
  document.addEventListener('touchend', onEnd)
  document.addEventListener('touchcancel', onEnd)
  return () => {
    delete document.documentElement.dataset.rubber
    document.removeEventListener('touchstart', onStart)
    document.removeEventListener('touchmove', onMove)
    document.removeEventListener('touchend', onEnd)
    document.removeEventListener('touchcancel', onEnd)
  }
}
