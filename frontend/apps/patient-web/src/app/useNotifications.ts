import type { DoctorNote, Notification } from '@alovia/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from './services'

const NOTIFICATIONS_KEY = ['notifications']

/** GET /patient/notifications: the backend creates any that are due, then returns the
 * unread ones (§10.2: generated when she opens the app). */
export function useNotifications() {
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: () => api.get<Notification[]>('/patient/notifications'),
  })
}

/** POST /patient/notifications/{id}/read or /dismiss; either removes it from the list. It leaves
 * the list at once (DEC-128: answer within 400 ms) and comes back if the server refuses. */
export function useMarkNotification() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'read' | 'dismiss' }) =>
      api.post<null>(`/patient/notifications/${id}/${action}`, {}),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY })
      const before = queryClient.getQueryData<Notification[]>(NOTIFICATIONS_KEY)
      queryClient.setQueryData<Notification[]>(NOTIFICATIONS_KEY, (list) =>
        list?.filter((n) => n.id !== id),
      )
      return { before }
    },
    onError: (_error, _vars, context) =>
      queryClient.setQueryData(NOTIFICATIONS_KEY, context?.before),
    onSettled: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  })
}

/** GET /patient/doctor-notes: notes her doctors shared, newest first (§10.3). */
export function useDoctorNotes() {
  return useQuery({
    queryKey: ['doctor-notes'],
    queryFn: () => api.get<DoctorNote[]>('/patient/doctor-notes'),
  })
}
