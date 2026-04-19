// 백엔드 schemas/auth.py + schemas/user.py 미러.

import type { Role } from './common'

export interface UserOut {
  id: number
  email: string
  role: Role
  created_at: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: 'bearer'
  user: UserOut
}
