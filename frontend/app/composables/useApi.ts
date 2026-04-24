export function useApi() {
  const config = useRuntimeConfig()
  const token = useCookie('token')

  async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token.value ? { Authorization: `Bearer ${token.value}` } : {})
    }

    const res = await fetch(`${config.public.apiBase}${path}`, {
      ...options,
      headers: { ...headers, ...(options.headers as Record<string, string> || {}) }
    })

    // Handle expired token
    if (res.status === 401) {
      token.value = null
      navigateTo('/login')
      throw new Error('Session expirée')
    }

    // Safe JSON parsing (handles non-JSON responses like 502 HTML)
    let data: any
    try {
      data = await res.json()
    } catch {
      throw new Error(`Erreur serveur (${res.status})`)
    }

    if (!res.ok) throw new Error(data.message || 'Request failed')
    return data as T
  }

  return {
    get: <T>(path: string) => api<T>(path),
    post: <T>(path: string, body?: unknown) =>
      api<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined })
  }
}
