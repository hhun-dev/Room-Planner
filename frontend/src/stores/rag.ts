import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  ChunkDetailOut,
  ChunkRow,
  EmbeddingDetailOut,
  EmbeddingRow,
  PageRow,
  ParsingDetailOut,
  RagDocumentSummary,
  RagTabKey,
} from '@/types/rag'
import { ragApi } from '@/api/rag'

// 청킹/파싱/임베딩 탭은 모든 문서의 row 를 한 테이블에 평탄화해 표시한다.
// 각 cache 는 documentId -> 상세 응답 Map 이고, computed flat list 는 store 가 합쳐 제공한다.
export const useRagStore = defineStore('rag', () => {
  const documents = ref<RagDocumentSummary[]>([])
  const isLoading = ref(false)

  const chunkCache = ref(new Map<number, ChunkDetailOut>())
  const parsingCache = ref(new Map<number, ParsingDetailOut>())
  const embeddingCache = ref(new Map<number, EmbeddingDetailOut>())
  const loadingKeys = ref(new Set<string>())

  function loadKey(type: RagTabKey, id: number): string {
    return `${type}:${id}`
  }

  function isLoadingDoc(type: RagTabKey, id: number): boolean {
    return loadingKeys.value.has(loadKey(type, id))
  }

  // 어떤 문서든 해당 type 의 데이터를 fetch 중이면 true. 테이블 loading 표시용.
  function isAnyLoading(type: RagTabKey): boolean {
    const prefix = `${type}:`
    for (const k of loadingKeys.value) if (k.startsWith(prefix)) return true
    return false
  }

  const allChunks = computed<ChunkRow[]>(() => {
    const out: ChunkRow[] = []
    for (const doc of documents.value) {
      const cached = chunkCache.value.get(doc.document_id)
      if (!cached) continue
      for (const c of cached.chunks) out.push({ ...c, document_id: doc.document_id })
    }
    return out
  })

  const allPages = computed<PageRow[]>(() => {
    const out: PageRow[] = []
    for (const doc of documents.value) {
      const cached = parsingCache.value.get(doc.document_id)
      if (!cached) continue
      for (const p of cached.pages) out.push({ ...p, document_id: doc.document_id })
    }
    return out
  })

  const allEmbeddings = computed<EmbeddingRow[]>(() => {
    const out: EmbeddingRow[] = []
    for (const doc of documents.value) {
      const cached = embeddingCache.value.get(doc.document_id)
      if (!cached) continue
      for (const s of cached.samples) out.push({ ...s, document_id: doc.document_id })
    }
    return out
  })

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

  // documents 전체에 대해 type 별 데이터 일괄 fetch. 이미 캐시된 문서는 건너뛴다.
  // allSettled 로 한 문서 실패가 나머지를 막지 않게 한다.
  async function fetchAllChunks(): Promise<void> {
    const tasks = documents.value
      .filter((d) => !chunkCache.value.has(d.document_id))
      .map((d) => ensureChunks(d.document_id))
    await Promise.allSettled(tasks)
  }
  async function fetchAllParsing(): Promise<void> {
    const tasks = documents.value
      .filter((d) => !parsingCache.value.has(d.document_id))
      .map((d) => ensureParsing(d.document_id))
    await Promise.allSettled(tasks)
  }
  async function fetchAllEmbedding(): Promise<void> {
    const tasks = documents.value
      .filter((d) => !embeddingCache.value.has(d.document_id))
      .map((d) => ensureEmbedding(d.document_id))
    await Promise.allSettled(tasks)
  }

  function reset(): void {
    documents.value = []
    isLoading.value = false
    chunkCache.value = new Map()
    parsingCache.value = new Map()
    embeddingCache.value = new Map()
    loadingKeys.value = new Set()
  }

  return {
    documents,
    isLoading,
    chunkCache,
    parsingCache,
    embeddingCache,
    loadingKeys,
    allChunks,
    allPages,
    allEmbeddings,
    isLoadingDoc,
    isAnyLoading,
    fetchDocuments,
    ensureChunks,
    ensureParsing,
    ensureEmbedding,
    fetchAllChunks,
    fetchAllParsing,
    fetchAllEmbedding,
    reset,
  }
})
