import type { DocumentListOut, DocumentOut } from '../types/document'
import { fetchClient } from './client'

export const documentApi = {
  list: async (): Promise<DocumentOut[]> => {
    const res = await fetchClient<DocumentListOut>('/documents')
    return res.items
  },

  upload: (file: File, options?: { useOcr?: boolean }) => {
    const form = new FormData()
    form.set('file', file)
    return fetchClient<DocumentOut>('/documents', {
      method: 'POST',
      body: form,
      params: options?.useOcr ? { use_ocr: true } : undefined,
    })
  },

  remove: (id: number) => fetchClient<void>(`/documents/${id}`, { method: 'DELETE' }),
}
