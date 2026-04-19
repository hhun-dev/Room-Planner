import type { LayoutIn, RoomOut } from '../types/room'
import { fetchClient } from './client'

export const roomApi = {
  list: () => fetchClient<RoomOut[]>('/rooms'),
  get: (id: number) => fetchClient<RoomOut>(`/rooms/${id}`),
  saveLayout: (id: number, layout: LayoutIn) =>
    fetchClient<void>(`/rooms/${id}/layout`, { method: 'PUT', body: layout }),
}
