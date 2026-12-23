const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')
const TOKEN_KEY = 'doubt-desk-token'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {})
  const storedToken = token ?? localStorage.getItem(TOKEN_KEY)

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  if (storedToken) {
    headers.set('Authorization', `Bearer ${storedToken}`)
  }

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new ApiError('Unable to reach the server. Check your connection and try again.', 0)
  }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : null

  if (!response.ok) {
    throw new ApiError(payload?.error?.message || 'Something went wrong. Please try again.', response.status)
  }

  return payload
}

export const authApi = {
  login: (credentials) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }),
  register: (details) => apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(details),
  }),
  me: (token) => apiRequest('/auth/me', { token }),
}

export const doubtApi = {
  list: (filters = {}) => {
    const query = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value !== undefined && value !== null) {
        query.set(key, value)
      }
    })
    const suffix = query.size ? `?${query.toString()}` : ''
    return apiRequest(`/doubts${suffix}`)
  },
  stats: () => apiRequest('/doubts/stats'),
  get: (id) => apiRequest(`/doubts/${encodeURIComponent(id)}`),
  create: (doubt) => apiRequest('/doubts', {
    method: 'POST',
    body: JSON.stringify(doubt),
  }),
  update: (id, changes) => apiRequest(`/doubts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  }),
  delete: (id) => apiRequest(`/doubts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
  answer: (id, body) => apiRequest(`/doubts/${encodeURIComponent(id)}/answer`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  }),
  resolve: (id) => apiRequest(`/doubts/${encodeURIComponent(id)}/resolve`, {
    method: 'PATCH',
    body: JSON.stringify({}),
  }),
}

export { TOKEN_KEY }
