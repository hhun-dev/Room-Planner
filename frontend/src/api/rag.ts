import type {
  ChunkDetail,
  ChunkRowOut,
  EmbeddingDetail,
  EmbeddingRowOut,
  ParsingDetail,
  ParsingRowOut,
} from '../types/rag'
import { fetchClient } from './client'

interface RowsEnvelope<T> {
  items: T[]
}

export const ragApi = {
  listChunks: () => fetchClient<RowsEnvelope<ChunkRowOut>>('/rag/chunks'),
  listParsings: () => fetchClient<RowsEnvelope<ParsingRowOut>>('/rag/parsings'),
  listEmbeddings: () => fetchClient<RowsEnvelope<EmbeddingRowOut>>('/rag/embeddings'),
  chunkDetail: (documentId: number) =>
    fetchClient<ChunkDetail>(`/rag/chunks/${documentId}/detail`),
  parsingDetail: (documentId: number) =>
    fetchClient<ParsingDetail>(`/rag/parsings/${documentId}/detail`),
  embeddingDetail: (documentId: number) =>
    fetchClient<EmbeddingDetail>(`/rag/embeddings/${documentId}/detail`),
}
