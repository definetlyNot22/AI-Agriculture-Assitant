/**
 * Thin HTTP client. When NEXT_PUBLIC_API_BASE_URL is set, requests go to the real backend;
 * otherwise the service layer falls back to local mock handlers so the UI works standalone.
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? ''

export const USE_MOCK_API = API_BASE_URL === ''

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = init?.body instanceof FormData
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...init?.headers,
    },
  })
  if (!res.ok) {
    throw new ApiError(`Request to ${path} failed`, res.status)
  }
  return res.json() as Promise<T>
}

export function simulateLatency<T>(value: T, ms = 600): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}
