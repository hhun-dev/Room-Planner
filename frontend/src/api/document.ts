import type { DocumentOut } from '../types/document'
import { fetchClient } from './client'

export const documentApi = {
  list: () => fetchClient<DocumentOut[]>('/documents'),

  upload: (file: File) => {
    const form = new FormData()
    form.set('file', file)
    return fetchClient<DocumentOut>('/documents', { method: 'POST', body: form })
  },

  remove: (id: number) => fetchClient<void>(`/documents/${id}`, { method: 'DELETE' }),
}
