import { Card } from '@alovia/ui'
import { ChevronRight, FileText, NotebookPen } from 'lucide-react'
import { Link } from 'react-router'

import { notificationTarget, notificationText } from '../../app/journey'
import { useMarkNotification, useNotifications } from '../../app/useNotifications'

// DEC-112 / owner 2026-11-21 (step 4 plan): these show as Home status cards, not in the bar
const STATUS_ICONS = { doctor_note: NotebookPen, result_available: FileText } as const
const isStatus = (type: string) => type in STATUS_ICONS

// the Home notification bar (§4.2) became the header bell, NotificationBell.tsx (owner 2026-12-07)

/** Home status cards (FRONTEND_REDESIGN §7.1 row 11): a new doctor note or result while its
 * notification is unread. Opening one marks it read, like the bar. */
export function StatusCards() {
  const notifications = useNotifications()
  const mark = useMarkNotification()
  const items = (notifications.data ?? []).filter((n) => isStatus(n.type))
  return items.map((n) => {
    const Icon = STATUS_ICONS[n.type as keyof typeof STATUS_ICONS]
    return (
      <Card key={n.id} className="p-0">
        <Link
          to={notificationTarget(n)}
          onClick={() => mark.mutate({ id: n.id, action: 'read' })}
          className="flex min-h-14 items-center gap-3 p-4 font-semibold no-underline"
        >
          <Icon aria-hidden="true" className="size-6 shrink-0 text-primary" />
          <span className="flex-1">{notificationText(n)}</span>
          <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted" />
        </Link>
      </Card>
    )
  })
}
