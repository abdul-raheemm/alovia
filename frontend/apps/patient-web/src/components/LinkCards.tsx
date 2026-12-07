import { cn } from '@alovia/ui'
import { ChevronRight, ExternalLink, Globe, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

// a press shrinks the card (like Button) instead of the global link dim
const PRESS =
  'transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out-strong)] active:scale-[0.98] active:opacity-100 motion-reduce:active:scale-100'

/** A tappable card that opens a page in the app (owner 2026-12-07): replaces a lone text link.
 * The whole card is the link; the label stays the link's text. `small` is a quiet centred pill
 * for secondary actions (owner: "Change pregnancy dates" should not stand out); it keeps the
 * 44 px tap height. */
export function PageCard({
  to,
  icon: Icon,
  label,
  small = false,
}: {
  to: string
  icon: LucideIcon
  label: string
  small?: boolean
}) {
  if (small)
    return (
      <Link
        to={to}
        className={cn(
          'flex min-h-11 items-center gap-2 self-center rounded-full border border-border bg-surface py-1.5 pr-3 pl-2 text-sm font-medium text-muted no-underline',
          PRESS,
        )}
      >
        <Icon aria-hidden="true" className="size-4 text-primary" />
        <span>{label}</span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
      </Link>
    )
  return (
    <Link
      to={to}
      className={cn(
        'flex min-h-14 items-center gap-3 rounded-lg border border-transparent bg-surface px-4 py-3 font-semibold text-text no-underline shadow-sm dark:border-border',
        PRESS,
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="flex-1">{label}</span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted" />
    </Link>
  )
}

/** Only http(s) sources become links (adapted from tool-ui Citation's sanitizeHref). */
function safeUrl(href: string): URL | null {
  try {
    const url = new URL(href)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}

/** A source as a citation card (layout adapted from tool-ui "Citation" on 21st.dev, owner
 * 2026-12-07): who published it on top (else the site's domain), the page title below, opens
 * outside the app. Without a usable URL it shows the same text, not as a link. */
export function SourceCard({
  href,
  publisher,
  title,
}: {
  href: string
  publisher?: string
  title: string
}) {
  const url = safeUrl(href)
  const from = publisher ?? url?.hostname.replace(/^www\./, '')
  const body = (
    <>
      <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
        <Globe aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">{from}</span>
        {url && <ExternalLink aria-hidden="true" className="ml-auto size-4 shrink-0" />}
      </span>
      <span className="font-semibold text-text">{title}</span>
    </>
  )
  const box =
    'flex min-h-14 flex-col gap-1 rounded-lg border border-border bg-surface px-4 py-3 no-underline'
  if (!url) return <p className={box}>{body}</p>
  return (
    <a href={url.href} target="_blank" rel="noreferrer" className={cn(box, PRESS)}>
      {body}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}
