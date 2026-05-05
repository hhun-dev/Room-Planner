import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  ChunkDetailOut,
  EmbeddingDetailOut,
  ParsingDetailOut,
  RagDocumentSummary,
  RagTabKey,
} from '@/types/rag'
import { ragApi } from '@/api/rag'

// 탭별로 같은 documents 목록을 다른 컬럼으로 표시. 행을 펼치면 해당 문서의 청크/페이지/임베딩
// 데이터를 lazy fetch 하고 메모리에 캐시한다 (탭 전환·재펼침 시 재요청 방지).
export const useRagStore = defineStore('rag', () => {
  const documents = ref<RagDocumentSummary[]>([])
  const isLoading = ref(false)

  const chunkCache = ref(new Map<number, ChunkDetailOut>())
  const parsingCache = ref(new Map<number, ParsingDetailOut>())
  const embeddingCache = ref(new Map<number, EmbeddingDetailOut>())
  // type+id 조합을 key 로 in-flight 상태 추적. 같은 행을 두 번 펼쳐도 중복 요청을 막는다.
  const loadingKeys = ref(new Set<string>())

  function loadKey(type: RagTabKey, id: number): string {
    return `${type}:${id}`
  }

  function isLoadingDoc(type: RagTabKey, id: number): boolean {
    return loadingKeys.value.has(loadKey(type, id))
  }

  async function fetchDocuments(): Promise<void> {
    isLoading.value = true
    try {
      documents.value = await ragApi.listDocuments()
    } finally {
      isLoading.value = false
    }
  }

  async function ensureChunks(id: number): Promise<ChunkDetailOut> {
    const cached = chunkCache.value.get(id)
    if (cached) return cached
    const key = loadKey('chunk', id)
    loadingKeys.value.add(key)
    try {
      const data = await ragApi.getChunks(id)
      chunkCache.value.set(id, data)
      return data
    } finally {
      loadingKeys.value.delete(key)
    }
  }

  async function ensureParsing(id: number): Promise<ParsingDetailOut> {
    const cached = parsingCache.value.get(id)
    if (cached) return cached
    const key = loadKey('parsing', id)
    loadingKeys.value.add(key)
    try {
      const data = await ragApi.getParsing(id)
      parsingCache.value.set(id, data)
      return data
    } finally {
      loadingKeys.value.delete(key)
    }
  }

  async function ensureEmbedding(id: number): Promise<EmbeddingDetailOut> {
    const cached = embeddingCache.value.get(id)
    if (cached) return cached
    const key = loadKey('embedding', id)
    loadingKeys.value.add(key)
    try {
      const data = await ragApi.getEmbedding(id)
      embeddingCache.value.set(id, data)
      return data
    } finally {
      loadingKeys.value.delete(key)
    }
  }

  return {
    documents,
    isLoading,
    chunkCache,
    parsingCache,
    embeddingCache,
    loadingKeys,
    isLoadingDoc,
    fetchDocuments,
    ensureChunks,
    ensureParsing,
    ensureEmbedding,
  }
})
