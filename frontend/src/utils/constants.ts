// 도메인 불변식 + 공통 상수. 루트 CLAUDE.md §5 참조.

export const GRID_SIZE = 10 as const
export const DAILY_CALL_LIMIT = 5 as const
export const PAGE_SIZE = 20 as const
export const CHUNK_PREVIEW_DIMS = 8 as const
export const EMBEDDING_DIM = 1536 as const

export const STORAGE_KEYS = {
  token: 'room-planner.token',
  user: 'room-planner.user',
  dailyCallCount: 'room-planner.dailyCallCount',
  dailyCallDate: 'room-planner.dailyCallDate',
  mockSessions: 'room-planner.mock.sessions',
  mockRooms: 'room-planner.mock.rooms',
  forceMock: 'forceMock',
} as const

export type StorageKey = typeof STORAGE_KEYS[keyof typeof STORAGE_KEYS]
