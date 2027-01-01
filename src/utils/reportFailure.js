import { useUiStore } from '@/stores/ui.store'

const REDIRECTING = [401, 423]

export const reportFailure = (what, fallback) => (err) => {
  const redirecting = REDIRECTING.includes(err?.response?.status)
  if (!redirecting && err?.code !== 'ERR_CANCELED') {
    const cause = err?.normalized?.message || err?.message || String(err)
    const message = `${what}: ${cause}`
    const ui = useUiStore()
    if (!ui.toasts.some((toast) => toast.message === message)) ui.pushToast({ type: 'error', message, timeout: 7000 })
  }
  return fallback
}

export const reportRejected = (what, results) => {
  results.filter((result) => result.status === 'rejected').forEach((result) => reportFailure(what)(result.reason))
  return results
}
