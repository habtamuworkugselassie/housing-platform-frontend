import api from './client'

/** What the platform told this account: an order moved on, a payment arrived, a quote was answered. */
export interface AppNotification {
  id: string
  title: string
  message: string
  type: string
  isRead: boolean
  /** Where in the portal it is dealt with, e.g. /workspace/purchases/<id>. */
  actionUrl: string | null
  /** Who caused it and the record it is about, when the server knows. */
  actorUserId?: string | null
  targetType?: string | null
  targetId?: string | null
  createdAt: string
}

export const notificationsApi = {
  list: async (size = 20): Promise<AppNotification[]> =>
    (await api.get<{ content: AppNotification[] }>('/notifications', { params: { page: 0, size } })).data?.content ?? [],
  unreadCount: async (): Promise<number> => Number((await api.get<number>('/notifications/unread-count')).data) || 0,
  markRead: async (id: string): Promise<void> => {
    await api.put(`/notifications/${id}/read`)
  },
  markAllRead: async (): Promise<void> => {
    await api.put('/notifications/read-all')
  }
}
