import { userMessage } from '@alovia/shared'
import { ErrorState, Sheet, Skeleton } from '@alovia/ui'
import {
  Bell,
  CalendarClock,
  CalendarDays,
  CheckCheck,
  Dna,
  FileText,
  NotebookPen,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import { notificationTarget, notificationText } from '../app/journey'
import { useMarkNotification, useNotifications } from '../app/useNotifications'

const ICONS: Record<string, LucideIcon> = {
  new_week: CalendarDays,
  new_month: CalendarDays,
  appointment_soon: CalendarClock,
  dates_updated: CalendarDays,
  doctor_note: NotebookPen,
  result_available: FileText,
  genetic_reviewed: Dna,
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })

/** Notification bell in the header (owner 2026-12-07, layout after the Illos notifications
 * popover on 21st.dev; replaces the Home notification bar of Journey §4.2). Shows the unread
 * count; opens a sheet with the unread notifications, newest first (bottom sheet on phones,
 * side panel on laptops). Tapping one opens its target and marks it read; each can be
 * dismissed; "Mark all read" marks every one read. */
export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const notifications = useNotifications()
  const mark = useMarkNotification()
  const items = notifications.data ?? []
  const count = items.length
  return (
    <>
      <button
        type="button"
        aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="relative flex size-11 shrink-0 items-center justify-center rounded-full text-text transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out-strong)] hover:bg-primary-soft active:scale-[0.97] motion-reduce:active:scale-100"
      >
        <Bell aria-hidden="true" className="size-6" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs leading-none font-semibold text-on-primary"
          >
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="notifications-title"
        className="max-lg:top-auto max-lg:bottom-0 max-lg:h-auto max-lg:max-h-[85dvh] max-lg:rounded-t-2xl"
      >
        <div className="flex h-full flex-col">
          <header className="flex items-center gap-2 border-b border-border bg-surface py-2 pr-2 pl-4">
            <h2 id="notifications-title" className="font-sans text-lg font-semibold">
              Notifications
            </h2>
            {count > 0 && (
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-sm font-semibold whitespace-nowrap text-primary">
                {count} new
              </span>
            )}
            <span className="flex-1" />
            <button
              type="button"
              aria-label="Close"
              onClick={() => setOpen(false)}
              className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-primary-soft"
            >
              <X aria-hidden="true" className="size-6" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto overscroll-contain px-2 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {/* its own row: beside the title it squeezed "Notifications" onto two lines at 375 px */}
            {count > 1 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => items.forEach((n) => mark.mutate({ id: n.id, action: 'read' }))}
                  className="flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-primary hover:bg-primary-soft"
                >
                  <CheckCheck aria-hidden="true" className="size-4" />
                  Mark all read
                </button>
              </div>
            )}
            {mark.isError && (
              <div className="p-2">
                <ErrorState message={userMessage(mark.error, 'patient')} />
              </div>
            )}
            {notifications.isPending ? (
              <div role="status" aria-label="Loading" className="flex flex-col gap-2 p-2">
                <Skeleton className="h-14 rounded-lg" />
                <Skeleton className="h-14 rounded-lg" />
              </div>
            ) : notifications.isError ? (
              <div className="p-2">
                <ErrorState
                  message={userMessage(notifications.error, 'patient')}
                  onRetry={() => void notifications.refetch()}
                />
              </div>
            ) : count === 0 ? (
              <p className="flex flex-col items-center gap-2 px-4 py-10 text-center text-muted">
                <Bell aria-hidden="true" className="size-8" />
                You&apos;re all caught up.
              </p>
            ) : (
              <ul className="flex flex-col">
                {items.map((n) => {
                  const text = notificationText(n)
                  const Icon = ICONS[n.type] ?? Bell
                  return (
                    <li
                      key={n.id}
                      className="flex items-center gap-1 rounded-lg hover:bg-primary-soft/50"
                    >
                      <Link
                        to={notificationTarget(n)}
                        onClick={() => {
                          mark.mutate({ id: n.id, action: 'read' })
                          setOpen(false)
                        }}
                        className="flex min-h-14 flex-1 items-center gap-3 py-2 pl-2 text-text no-underline"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
                          <Icon aria-hidden="true" className="size-5" />
                        </span>
                        <span className="flex flex-col">
                          <span className="font-semibold">{text}</span>
                          <time dateTime={n.created_at} className="text-sm text-muted">
                            {when(n.created_at)}
                          </time>
                        </span>
                      </Link>
                      <button
                        type="button"
                        aria-label={`Dismiss: ${text}`}
                        onClick={() => mark.mutate({ id: n.id, action: 'dismiss' })}
                        className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-primary-soft"
                      >
                        <X aria-hidden="true" className="size-5" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </Sheet>
    </>
  )
}
