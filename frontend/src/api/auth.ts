import type { LoginRequest, LoginResponse, UserOut } from '../types/auth'
import { fetchClient } from './client'

export const authApi = {
  login: (payload: LoginRequest) =>
    fetchClient<LoginResponse>('/auth/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),
  me: () => fetchClient<UserOut>('/auth/me'),
  logout: () => fetchClient<void>('/auth/logout', { method: 'POST' }),
}
