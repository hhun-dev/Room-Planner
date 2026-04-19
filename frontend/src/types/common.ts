// 백엔드 schemas/common.py 미러.

export type Role = 'user' | 'admin'

export interface ApiError {
  code: string
  message: string
  status: number
  detail?: unknown
}

export interface Paginated<T> {
  items: T[]
  nextCursor: string | null
  total?: number
}
