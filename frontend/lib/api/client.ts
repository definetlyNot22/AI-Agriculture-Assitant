/**
 * Centralized HTTP API client for the FastAPI Smart Agriculture Assistant backend.
 * Reads NEXT_PUBLIC_API_URL (with fallback to NEXT_PUBLIC_API_BASE_URL and localhost:8000 in dev).
 */

const TOKEN_STORAGE_KEY = 'agrisense_access_token'
export const UNAUTHORIZED_EVENT = 'agrisense:unauthorized'

function normalizeBaseUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '')
  if (!trimmed) {
    return typeof window !== 'undefined' && window.location.hostname === 'localhost'
      ? 'http://localhost:8000'
      : 'http://localhost:8000'
  }
  // If an env var includes a trailing /api suffix, strip it because all endpoint paths start with /api/...
  return trimmed.endsWith('/api') ? trimmed.slice(0, -4) : trimmed
}

export const API_URL = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL,
)

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public detail?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export class BackendEndpointUnavailableError extends Error {
  constructor(
    public endpoint: string,
    message: string,
  ) {
    super(message)
    this.name = 'BackendEndpointUnavailableError'
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function extractErrorMessage(payload: unknown, fallbackStatus: number): string {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    if (typeof record.detail === 'string' && record.detail.trim()) {
      return record.detail
    }
    if (Array.isArray(record.detail) && record.detail.length > 0) {
      const first = record.detail[0] as Record<string, unknown> | undefined
      if (first && typeof first.msg === 'string') {
        const loc = Array.isArray(first.loc) ? first.loc.slice(1).join('.') : ''
        return loc ? `${loc}: ${first.msg}` : first.msg
      }
    }
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message
    }
  }
  return `Request failed with status ${fallbackStatus}`
}

export interface ApiRequestOptions extends RequestInit {
  skipAuth?: boolean
}

export async function apiRequest<T>(path: string, init: ApiRequestOptions = {}): Promise<T> {
  const { skipAuth = false, headers: customHeaders, ...restInit } = init
  const isFormData = restInit.body instanceof FormData
  const token = skipAuth ? null : getAuthToken()

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }

  if (customHeaders) {
    const normalized = new Headers(customHeaders)
    normalized.forEach((value, key) => {
      headers[key] = value
    })
  }

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...restInit,
      headers,
    })
  } catch {
    throw new ApiError(
      'Unable to reach the backend server. Please verify the API service is running and NEXT_PUBLIC_API_URL is configured.',
      0,
    )
  }

  const contentType = res.headers.get('content-type') ?? ''
  let parsedBody: unknown = null
  if (contentType.includes('application/json')) {
    try {
      parsedBody = await res.json()
    } catch {
      parsedBody = null
    }
  } else {
    const text = await res.text().catch(() => '')
    parsedBody = text ? { detail: text } : null
  }

  if (!res.ok) {
    if (res.status === 401 && !skipAuth && typeof window !== 'undefined') {
      setAuthToken(null)
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
    }
    throw new ApiError(extractErrorMessage(parsedBody, res.status), res.status, parsedBody)
  }

  return parsedBody as T
}
