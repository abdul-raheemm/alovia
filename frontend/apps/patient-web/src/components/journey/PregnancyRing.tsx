import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'

import { cn } from '@alovia/ui'

import { illustrationAlt, illustrationSrc } from '../../app/journey'
import {
  angleOf,
  arcAngles,
  arcPath,
  dayAtPoint,
  GAP_DEG,
  MAX_DAY,
  pointAt,
  trimesterOf,
} from '../../app/ring'

const R = 140
const STROKE = 10
let lineDrawn = false
// the month seen on the previous Home, so the image fades only when a new month starts (§7.3)
let lastMonth: number | null = null

/** One [start angle, end angle, depth %] segment per elapsed week, kept inside its trimester arc
 * (never across a gap). Depth runs 0 (week 0) to 100 (today), so the line deepens towards today. */
function hennaWeeks(todayWeeks: number): [number, number, number, 0 | 1 | 2][] {
  const out: [number, number, number, 0 | 1 | 2][] = []
  for (let w = 0; w < todayWeeks; w++) {
    const trimester = trimesterOf(w)
    const [, arcEnd] = arcAngles(trimester)
    // 0.3 degrees of overlap hides the hairline seam between butt-capped segments
    const end = Math.min(arcEnd, angleOf(Math.min(w + 1, todayWeeks)) + 0.3)
    // week 0 starts with a round, drawn end, pulled back half a stroke so the length stays true
    const start = w === 0 ? angleOf(0) + CAP_DEG : angleOf(w)
    const depth = todayWeeks <= 1 ? 100 : Math.round((w / (todayWeeks - 1)) * 100)
    out.push([start, Math.max(start, end), depth, trimester])
  }
  return out
}
/** Half the stroke width as degrees of arc at radius R. */
const CAP_DEG = (STROKE / 2 / R) * (180 / Math.PI)
const ARC_COLOURS = ['var(--color-arc-1)', 'var(--color-arc-2)', 'var(--color-arc-3)']
const RING_LABEL =
  'Pregnancy ring in three parts: first trimester weeks 0 to 13, second trimester weeks 14 to 27, third trimester weeks 28 to 42.'

/** The pregnancy ring (FRONTEND_REDESIGN §7.2, §7.3). Drag the "Wk" marker to preview any week
 * from 0 to 42; nothing is saved (§11 rule 2). The marker is hidden from screen readers and the
 * keyboard (the drag-only exception, PRODUCT.md); every fact is also real text in the headline.
 * The month image always shows today's month, never the previewed one. */
export function PregnancyRing({
  today,
  previewDay,
  onPreview,
  month,
}: {
  today: number
  previewDay: number
  onPreview: (day: number) => void
  month: number
}) {
  // the line draws itself in on the first Home of this page load only (like the card rise)
  const [drawIn] = useState(() => !lineDrawn)
  useEffect(() => {
    lineDrawn = true
  }, [])
  const [monthBefore] = useState(() => lastMonth)
  useEffect(() => {
    lastMonth = month
  }, [month])
  const fadeMonth = monthBefore !== null && monthBefore !== month
  const svg = useRef<SVGSVGElement>(null)
  const marker = useRef<SVGGElement>(null)
  const [dragging, setDragging] = useState(false)
  const reduceMotion = useReducedMotion()
  // §5.4: when the marker moves without a drag ("Back to today") it glides on a short spring;
  // the text above changes at once (§11 rule 10). No spring with reduced motion. The glide moves
  // only the marker (a motion value), so the rest of the ring is not redrawn on every frame.
  const shownDay = useMotionValue(previewDay)
  useEffect(() => {
    if (dragging || reduceMotion) {
      shownDay.set(previewDay)
      return
    }
    const glide = animate(shownDay, previewDay, { type: 'spring', stiffness: 400, damping: 40 })
    return () => glide.stop()
  }, [previewDay, dragging, reduceMotion, shownDay])
  const mx = useTransform(shownDay, (d) => pointAt(angleOf(d / 7), R)[0])
  const my = useTransform(shownDay, (d) => pointAt(angleOf(d / 7), R)[1])
  // Phone browsers ignore `touch-action` on SVG shapes, so a touch on the marker would scroll the
  // page and cancel the drag. A non-passive touchstart (React's are passive) stops that scroll.
  useEffect(() => {
    const g = marker.current
    if (!g) return
    const stop = (e: TouchEvent) => e.preventDefault()
    g.addEventListener('touchstart', stop, { passive: false })
    return () => g.removeEventListener('touchstart', stop)
  }, [])

  function dayFor(e: PointerEvent) {
    const box = svg.current?.getBoundingClientRect()
    if (!box) return previewDay
    const scale = 320 / box.width
    return dayAtPoint(
      (e.clientX - box.left) * scale,
      (e.clientY - box.top) * scale,
      160,
      160,
      previewDay,
    )
  }
  function release() {
    shownDay.set(previewDay) // the marker stays where the finger let go
    setDragging(false)
  }
  function move(e: PointerEvent) {
    if (!dragging) return
    const day = dayFor(e)
    if (day === previewDay) return
    // §7.2 haptics: one short pulse per day change, only where supported, never with reduced motion
    if (!reduceMotion && 'vibrate' in navigator) navigator.vibrate(8)
    onPreview(day)
  }

  const todayWeeks = Math.min(today, MAX_DAY) / 7
  const [tx, ty] = pointAt(angleOf(todayWeeks), R)
  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[300px] lg:max-w-[340px]"
      data-dragging={dragging || undefined}
    >
      <svg
        ref={svg}
        viewBox="0 0 320 320"
        role="img"
        aria-label={RING_LABEL}
        className="absolute inset-0 size-full overflow-visible"
      >
        {/* DEC-120 Mehendi: a dotted "pencil guide" for the whole ring (decorative) */}
        {([0, 1, 2] as const).map((i) => {
          const [a, b] = arcAngles(i)
          return (
            <path
              key={i}
              d={arcPath(a, b, R)}
              stroke="var(--color-muted)"
              strokeOpacity={0.55}
              strokeWidth={2}
              strokeDasharray="0.5 7"
              strokeLinecap="round"
              fill="none"
            />
          )
        })}
        {/* the henna line up to today, deepening week by week from arc-1 to arc-3 */}
        {/* animate step: on the first Home of a page load the line draws itself in, week by week
            (index.css .henna-draw; off with reduced motion) */}
        <g className={drawIn ? 'henna-draw' : undefined}>
          {hennaWeeks(todayWeeks).map(([a, b, depth, trimester], w) => (
            <path
              key={w}
              d={arcPath(a, b, R)}
              pathLength={1}
              // the attribute is the fallback where color-mix() is not supported
              stroke={ARC_COLOURS[trimester]}
              style={
                {
                  stroke: `color-mix(in oklab, ${ARC_COLOURS[2]} ${depth}%, ${ARC_COLOURS[0]})`,
                  '--i': w,
                } as CSSProperties
              }
              strokeLinecap={w === 0 ? 'round' : 'butt'}
              strokeWidth={STROKE}
              fill="none"
            />
          ))}
        </g>
        {/* the inner line and trimester dots settle in once the line has been drawn */}
        <g
          className={drawIn ? 'henna-after' : undefined}
          style={{ '--n': Math.ceil(todayWeeks) } as CSSProperties}
        >
          {/* a second fine line inside, like the double stroke of a henna border */}
          {([0, 1, 2] as const).map((i) => {
            const [a, b] = arcAngles(i)
            const end = Math.min(b, angleOf(todayWeeks))
            return end > a ? (
              <path
                key={i}
                d={arcPath(a, end, R - 13)}
                stroke={ARC_COLOURS[1]}
                strokeOpacity={0.6}
                strokeWidth={1.5}
                fill="none"
              />
            ) : null
          })}
          {/* a small dot where each later trimester begins, once the line has reached it */}
          {([1, 2] as const).map((i) => {
            const [a] = arcAngles(i)
            if (angleOf(todayWeeks) < a) return null
            const [x, y] = pointAt(a - GAP_DEG / 2, R)
            return <circle key={i} cx={x} cy={y} r={3.5} fill={ARC_COLOURS[2]} />
          })}
        </g>
        {/* today dot: stays at today while the marker is dragged away */}
        <circle
          cx={tx}
          cy={ty}
          r={5}
          fill="var(--color-arc-3)"
          stroke="var(--color-surface)"
          strokeWidth={2}
        />
        <g
          ref={marker}
          data-ring-marker=""
          aria-hidden="true"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            setDragging(true)
          }}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}
          className="cursor-grab touch-none active:cursor-grabbing"
        >
          {/* 44 px bubble; surface + text tokens (a checked pair in both themes) */}
          <motion.g style={{ x: mx, y: my }}>
            <circle
              r={23}
              fill="var(--color-surface)"
              stroke="var(--color-primary)"
              strokeWidth={2}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={14}
              fontWeight={700}
              fill="var(--color-text)"
              className="pointer-events-none select-none tabular-nums"
            >
              Wk {Math.floor(previewDay / 7)}
            </text>
          </motion.g>
        </g>
      </svg>
      {/* centre: today's month image on a disc (white in dark mode too: the artwork has a white
          background and is never inverted, §7.3 "Fit"), and the caption, always today's month */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
        <div
          key={month}
          className={cn(
            fadeMonth && 'ring-fade',
            'aspect-square w-[47%] overflow-hidden rounded-full bg-surface dark:bg-white',
          )}
        >
          <img
            src={illustrationSrc(month)}
            alt={illustrationAlt(month)}
            width={160}
            height={160}
            className="ring-float size-full object-contain p-[6%]"
          />
        </div>
        <p className="text-sm font-semibold">Month {month} · now</p>
      </div>
    </div>
  )
}
