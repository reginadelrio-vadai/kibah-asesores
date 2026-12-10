/** fetch para el navegador: lanza Error con el mensaje `error` que regresa la API. */
export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json', ...(init.headers ?? {}) } : init.headers,
  })
  const body = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new Error(body.error || `Error ${res.status}`)
  return body
}

export function jsonBody(data: unknown): RequestInit['body'] {
  return JSON.stringify(data)
}
