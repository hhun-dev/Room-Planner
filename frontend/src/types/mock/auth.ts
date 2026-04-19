import type { LoginResponse, UserOut } from '../auth'

export const mockAdminUser: UserOut = {
  id: 1,
  email: 'demo@example.com',
  role: 'admin',
  created_at: '2026-01-05T09:00:00.000Z',
}

export function mockUserFromEmail(email: string): UserOut {
  if (email === 'demo@example.com') return mockAdminUser
  return {
    id: 2,
    email,
    role: 'user',
    created_at: new Date().toISOString(),
  }
}

function base64UrlEncode(input: string): string {
  return btoa(input)
    .replace(/=+$/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function buildMockToken(user: UserOut): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const now = Math.floor(Date.now() / 1000)
  const payload = base64UrlEncode(JSON.stringify({
    sub: user.id,
    email: user.email,
    role: user.role,
    iat: now,
    exp: now + 7 * 24 * 3600,
  }))
  return `${header}.${payload}.mocksignature`
}

export function buildMockLoginResponse(user: UserOut): LoginResponse {
  return {
    access_token: buildMockToken(user),
    token_type: 'bearer',
    user,
  }
}
