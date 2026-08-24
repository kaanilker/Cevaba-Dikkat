const API = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.detail || 'İstek tamamlanamadı.')
  return body
}

export const api = {
  createAssessment: (data) => request('/assessments', { method: 'POST', body: JSON.stringify(data) }),
  addTerm: (id, data) => request(`/assessments/${id}/terms`, { method: 'POST', body: JSON.stringify(data) }),
  addAnswers: (id, answers) => request(`/assessments/${id}/answers`, { method: 'POST', body: JSON.stringify({ answers }) }),
  evaluate: (id) => request(`/assessments/${id}/evaluate`, { method: 'POST' }),
  health: () => request('/health'),
}
