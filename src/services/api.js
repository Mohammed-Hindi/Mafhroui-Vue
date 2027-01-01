import axios from 'axios'
import { STORAGE_KEYS } from '@/utils/constants'
import { normalizeError, readBlobError } from '@/utils/errorDetails'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

const RETRY_STATUSES = [408, 425, 429, 502, 503, 504]
const MAX_RETRIES = 2

function shouldRetry(error) {
  const config = error.config
  if (!config || config.__noRetry) return false
  if ((config.method || 'get').toLowerCase() !== 'get') return false
  if ((config.__retryCount || 0) >= MAX_RETRIES) return false
  if (!error.response) return error.code !== 'ERR_CANCELED'
  return RETRY_STATUSES.includes(error.response.status)
}

function retryDelay(attempt, error) {
  const retryAfter = Number(error.response?.headers?.['retry-after'])
  if (retryAfter > 0) return Math.min(retryAfter * 1000, 5000)
  return 400 * 2 ** attempt + Math.random() * 200
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  const termId = localStorage.getItem(STORAGE_KEYS.SEMESTER)
  if (termId) {
    config.params = { ...config.params, term_id: termId }
  }

  const isUpload = typeof FormData !== 'undefined' && config.data instanceof FormData
  if (isUpload) config.headers.delete('Content-Type')
  const isBulk = /\/(import\/(confirm|revert)|sync\/|notify\/bulk\/send|tasks\/batch)/.test(config.url || '')
  if (isUpload || isBulk) {
    config.timeout = 120000
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (shouldRetry(error)) {
      const config = error.config
      config.__retryCount = (config.__retryCount || 0) + 1
      await new Promise((resolve) => setTimeout(resolve, retryDelay(config.__retryCount - 1, error)))
      return api(config)
    }

    await readBlobError(error)
    error.normalized = normalizeError(error)

    if (error.response) {
      if (error.response.status === 423) {
        window.location.href = '/change-password'
      } else if (
        error.response.status === 401 &&
        !error.config?.url?.includes('/login') &&
        !error.config?.url?.includes('/invite')
      ) {
        const hadSession = !!localStorage.getItem('token')
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        localStorage.removeItem(STORAGE_KEYS.SEMESTER)
        if (!error.config?.url?.includes('/logout')) {
          const page = window.location.pathname + window.location.search
          if (hadSession) sessionStorage.setItem(STORAGE_KEYS.SESSION_ENDED, error.normalized.message)
          if (!page.startsWith('/login')) window.location.href = `/login?redirect=${encodeURIComponent(page)}`
        }
      }
    }

    return Promise.reject(error)
  },
)

export const sendEmail = ({ to, subject, message }) => api.post('/email/send', { to, subject, message })

export const normalizeWhats = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return ''
  const full = digits.startsWith('970') || digits.startsWith('972') ? digits : `970${digits.replace(/^0+/, '')}`
  return /^(970|972)5\d{8}$/.test(full) ? full : ''
}

export const sendWhatsapp = async (recipients, message, context = 'reminder') => {
  const list = (Array.isArray(recipients) ? recipients : [recipients])
    .map((r) => ({ phone: normalizeWhats(r.phone ?? r.whats ?? r.whatsapp), name: r.name || undefined, user_id: r.user_id ?? r.id ?? undefined }))
    .filter((r) => r.phone)
  if (!list.length) return { queued: 0, delivery_ids: [] }
  const { data } = await api.post('/whatsapp/send', { recipients: list, message, context })
  return data
}

export default api