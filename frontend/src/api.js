export const API = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...options.headers }, ...options })
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Không thể kết nối máy chủ.')
  return response.status === 204 ? null : response.json()
}

export function mediaUrl(path) { return path ? new URL(path, API).href : '' }
