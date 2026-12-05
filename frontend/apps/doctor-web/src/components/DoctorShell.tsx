import { useAuth, type Me } from '@alovia/shared'
import { Button, cn, Logo, setThemeChoice, Sheet, ThemeSwitch } from '@alovia/ui'
import {
  Bell,
  ChevronDown,
  CircleUser,
  ClipboardCheck,
  Dna,
  Home,
  Moon,
  Search,
  Shield,
  Sun,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router'

import { Inbox, useInbox } from './Inbox'

type NavItem = { to: string; label: string; short: string; Icon: LucideIcon }

// DESIGN_SYSTEM §11: Home, Patients, Genetic review, Rule review, Admin (admin only).
// `short` is the phone dock label; it is always part of `label` (WCAG 2.5.3 label in name).
const NAV: NavItem[] = [
  { to: '/home', label: 'Home', short: 'Home', Icon: Home },
  { to: '/patients', label: 'Patients', short: 'Patients', Icon: Users },
  { to: '/genetic-review', label: 'Genetic review', short: 'Genetic', Icon: Dna },
  { to: '/rule-review', label: 'Rule review', short: 'Rule review', Icon: ClipboardCheck },
]
const ADMIN: NavItem = { to: '/admin', label: 'Admin', short: 'Admin', Icon: Shield }

/** Signed-in doctor layout, glass version (DEC-119, after the 21st.dev "glassy dashboard"):
 * a soft backdrop; a top pill with the logo, patient search ("/" focuses it), the needs-attention
 * bell, a light/dark button and the user menu; one glass stage that fills the rest of the screen
 * on tablets and laptops (pages lay out their own panels inside it and only those panels scroll);
 * an icon dock on the stage's left edge and a labelled dock on its bottom edge, with a pill that
 * slides to the open page. The page scrolls; on phones only the bottom dock stays, fixed. */
export function DoctorShell({ me }: { me: Me }) {
  const { client } = useAuth()
  const [inboxOpen, setInboxOpen] = useState(false)
  const items = me.user.role === 'admin' ? [...NAV, ADMIN] : NAV

  return (
    <div className="min-h-dvh">
      <div className="glass-backdrop" aria-hidden="true" />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-40 focus:p-2">
        Skip to content
      </a>
      <div className="mx-auto w-[calc(100%-24px)] pt-3 pb-[calc(80px+env(safe-area-inset-bottom))] md:w-[calc(100%-74px)] md:pt-5 md:pb-9 xl:w-[min(calc(100%-100px),1600px)]">
        {/* z-30: the user menu opens over the stage (both are glass, each its own layer) */}
        <header className="glass-rail relative z-30 grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-[21px] p-2 md:min-h-[60px] md:grid-cols-[minmax(0,1fr)_minmax(240px,440px)_minmax(0,1fr)] md:rounded-full md:py-1.5 md:pr-2 md:pl-3">
          <div className="min-w-0 pl-1">
            <Logo />
          </div>
          <PatientSearch />
          <div className="flex items-center justify-end gap-1.5 max-md:col-start-2 max-md:row-start-1">
            <ThemeToggle />
            <InboxBell onOpen={() => setInboxOpen(true)} />
            <UserMenu
              name={me.doctor?.name ?? me.user.email}
              role={me.user.role}
              onSignOut={() => void client.auth.signOut()}
            />
          </div>
        </header>
        <div className="relative mt-3">
          <Dock items={items} side />
          {/* the stage: no wrapper boxes, so each page's own first box comes first. The bottom
              padding keeps content clear of the bottom dock that overlaps the stage's edge. */}
          <main
            id="main"
            className="glass-stage rounded-[23px] p-3.5 md:rounded-[34px] md:px-[clamp(34px,3vw,44px)] md:pt-[clamp(18px,2vw,30px)] md:pb-12"
          >
            <Outlet context={{ me, openInbox: () => setInboxOpen(true) } satisfies ShellContext} />
          </main>
          <Dock items={items} />
        </div>
      </div>
      <Sheet
        open={inboxOpen}
        onClose={() => setInboxOpen(false)}
        labelledBy="inbox-sheet-heading"
        className="overflow-y-auto"
      >
        {/* a link inside the inbox opens a patient page: close the sheet with it */}
        <div
          className="flex flex-col gap-3 p-4"
          onClickCapture={(e) => {
            if ((e.target as HTMLElement).closest('a')) setInboxOpen(false)
          }}
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => setInboxOpen(false)}
            className="flex size-11 items-center justify-center self-end rounded-full hover:bg-primary-soft"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
          <Inbox headingId="inbox-sheet-heading" />
        </div>
      </Sheet>
    </div>
  )
}

/** The theme on <html> right now ('light' | 'dark'), kept in step by watching data-theme, so the
 * top-bar button and the user menu's three-way switch always agree. */
function useThemeName(): 'light' | 'dark' {
  return useSyncExternalStore(
    (onChange) => {
      const watch = new MutationObserver(onChange)
      watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
      return () => watch.disconnect()
    },
    () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'),
  )
}

/** One-tap light/dark (as in the reference). "System" stays in the user menu's switch. */
function ThemeToggle() {
  const theme = useThemeName()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={() => setThemeChoice(next)}
      className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-(--glass-card) hover:bg-primary-soft"
    >
      {theme === 'dark' ? (
        <Sun aria-hidden="true" className="size-[18px]" />
      ) : (
        <Moon aria-hidden="true" className="size-[18px]" />
      )}
    </button>
  )
}

/** A dock of page links with a pill under the open page that slides when it changes (transform
 * only). `side`: icons with a tooltip on the stage's left edge (tablet and up). Otherwise: labels
 * on the stage's bottom edge, fixed to the bottom of the screen on phones with short labels. */
function Dock({ items, side = false }: { items: NavItem[]; side?: boolean }) {
  const nav = useRef<HTMLElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const container = nav.current
    const indicator = marker.current
    if (!container || !indicator) return
    const adjust = () => {
      const current = container.querySelector<HTMLElement>('[aria-current="page"]')
      if (!current) {
        indicator.dataset.ready = 'false'
        return
      }
      indicator.style.width = `${current.offsetWidth}px`
      indicator.style.height = `${current.offsetHeight}px`
      indicator.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`
      indicator.dataset.ready = 'true'
    }
    const observer = new ResizeObserver(adjust)
    observer.observe(container)
    container.querySelectorAll('a').forEach((link) => observer.observe(link))
    adjust()
    return () => observer.disconnect()
  }, [pathname, items.length])

  return (
    <nav
      ref={nav}
      aria-label={side ? 'Shortcuts' : 'Main'}
      className={cn(
        'glass-rail z-20 flex items-center gap-[3px] rounded-full p-1',
        side
          ? 'absolute top-[clamp(66px,16vh,153px)] -left-6 hidden flex-col md:flex'
          : 'fixed inset-x-[11px] bottom-[calc(9px+env(safe-area-inset-bottom))] justify-between md:absolute md:inset-x-auto md:bottom-[-24px] md:left-1/2 md:-translate-x-1/2',
      )}
    >
      <span ref={marker} className="dock-indicator" aria-hidden="true" />
      {items.map(({ to, label, short, Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              'group relative z-[1] flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full text-sm font-semibold whitespace-nowrap text-text no-underline',
              side
                ? 'p-0'
                : 'max-md:min-h-[47px] max-md:flex-1 max-md:flex-col max-md:gap-0.5 max-md:px-1 max-md:text-xs md:px-3.5',
              isActive ? 'text-primary' : 'hover:bg-primary-soft',
            )
          }
        >
          <Icon aria-hidden="true" className="size-4 shrink-0" />
          {side ? (
            <>
              <span className="sr-only">{label}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[calc(100%+7px)] hidden rounded-sm border border-border bg-surface px-2.5 py-1.5 text-text shadow-md group-hover:inline group-focus-visible:inline"
              >
                {label}
              </span>
            </>
          ) : (
            <>
              <span className="max-md:sr-only">{label}</span>
              <span aria-hidden="true" className="md:hidden">
                {short}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

/** The needs-attention inbox behind a bell (Dashboard §7): a dot while unseen items exist; the
 * count is in the button's name. The dot is primary, never the urgent colour (reserved for L1). */
function InboxBell({ onOpen }: { onOpen: () => void }) {
  const unseen = useInbox().data?.length ?? 0
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={unseen ? `Needs attention, ${unseen} unseen` : 'Needs attention'}
      onClick={onOpen}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-(--glass-card) hover:bg-primary-soft"
    >
      <Bell aria-hidden="true" className="size-[18px]" />
      {unseen > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-2.5 right-2.5 size-2 rounded-full bg-primary ring-2 ring-surface"
        />
      )}
    </button>
  )
}

/** Global patient search (§8.1): "/" focuses it from anywhere except a text field; Enter opens
 * the patient list filtered by the name. */
function PatientSearch() {
  const input = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest('input, textarea, select')
      if (e.key === '/' && !typing) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  function go(e: FormEvent) {
    e.preventDefault()
    const q = input.current?.value.trim() ?? ''
    void navigate(q ? `/patients?q=${encodeURIComponent(q)}` : '/patients')
  }
  return (
    <form
      role="search"
      onSubmit={go}
      className="relative min-w-0 max-md:col-span-2 max-md:row-start-2"
    >
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
      />
      <input
        ref={input}
        type="search"
        aria-label="Search patients"
        placeholder="Search patients ( / )"
        className="h-11 w-full rounded-full border border-border bg-(--glass-card) pr-4 pl-10 text-base"
      />
    </form>
  )
}

/** Name and role, theme, Sign out (§8.1 user menu). The theme switch lives here on every screen
 * size so the top pill keeps its three-part layout. */
function UserMenu({
  name,
  role,
  onSignOut,
}: {
  name: string
  role: string
  onSignOut: () => void
}) {
  const theme = useThemeName()
  return (
    <details className="relative">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-full border border-border bg-(--glass-card) px-3 hover:bg-primary-soft">
        <CircleUser aria-hidden="true" className="size-5 shrink-0" />
        <span className="max-w-40 truncate text-sm max-md:sr-only">{name}</span>
        <ChevronDown aria-hidden="true" className="size-4" />
      </summary>
      <div className="absolute right-0 z-30 mt-2 flex w-72 flex-col gap-3 rounded-md border border-border bg-surface p-3 shadow-md">
        <p className="text-sm">
          <span className="block font-semibold">{name}</span>
          <span className="text-muted">{role}</span>
        </p>
        <ThemeSwitch key={theme} compact />
        <Button variant="secondary" onClick={onSignOut}>
          Sign out
        </Button>
      </div>
    </details>
  )
}

type ShellContext = { me: Me; openInbox: () => void }

export function useMe(): Me {
  return useOutletContext<ShellContext>().me
}

/** opens the needs-attention sheet (the bell's panel) from a page, e.g. the home "More" button */
export function useOpenInbox(): () => void {
  return useOutletContext<ShellContext>().openInbox
}
