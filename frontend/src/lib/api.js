const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

export function getToken() {
  return localStorage.getItem('adfusion_token')
}

export function setToken(token) {
  localStorage.setItem('adfusion_token', token)
}

export function clearToken() {
  localStorage.removeItem('adfusion_token')
}

async function request(path, options = {}) {
  const headers = options.headers || {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  const contentType = res.headers.get('content-type') || ''
  const payload = contentType.includes('application/json') ? await res.json() : await res.text()
  if (!res.ok) {
    const detail = payload?.detail || payload?.message || payload || 'Request failed'
    throw new Error(detail)
  }
  return payload
}

export const api = {
  register: (data) => request('/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  login: (data) => request('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  me: () => request('/auth/me'),
  history: () => request('/generation/history'),
  generate: (formData) => request('/generation/generate', { method: 'POST', body: formData }),
  checkout: (plan) => request('/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan }) }),
  addDevCredits: (amount = 25) => request(`/billing/dev-add-credits?amount=${amount}`, { method: 'POST' }),
}
