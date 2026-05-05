import type {
  ChunkDetailOut,
  EmbeddingDetailOut,
  ParsingDetailOut,
  RagDocumentListOut,
  RagDocumentSummary,
} from '../types/rag'
import { fetchClient } from './client'

export const ragApi = {
  listDocuments: async (): Promise<RagDocumentSummary[]> => {
    const res = await fetchClient<RagDocumentListOut>('/rag/documents')
    return res.items
  },

  getChunks: (documentId: number): Promise<ChunkDetailOut> =>
    fetchClient<ChunkDetailOut>(`/rag/documents/${documentId}/chunks`),

  getParsing: (documentId: number): Promise<ParsingDetailOut> =>
    fetchClient<ParsingDetailOut>(`/rag/documents/${documentId}/parsing`),

  getEmbedding: (documentId: number): Promise<EmbeddingDetailOut> =>
    fetchClient<EmbeddingDetailOut>(`/rag/documents/${documentId}/embedding`),
}
