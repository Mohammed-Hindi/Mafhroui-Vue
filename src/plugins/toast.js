import { useUiStore } from '@/stores/ui.store'
import { recallError, remember } from '@/utils/errorDetails'

/**
 * يوفّر this.$toast داخل أي مكوّن Options API.
 * يكتب على ui.store، و ToastContainer.vue يعرض القائمة.
 */
export default {
  install(app) {
    const toast = {
      success: (message, timeout) => useUiStore().pushToast({ type: 'success', message, timeout }),
      error: (message, timeout) => {
        const details = recallError(message)
        return useUiStore().pushToast({ type: 'error', message, details, timeout: timeout ?? (details ? 0 : 7000) })
      },
      warning: (message, timeout) => useUiStore().pushToast({ type: 'warning', message, timeout }),
      info: (message, timeout) => useUiStore().pushToast({ type: 'info', message, timeout })
    }
    app.config.globalProperties.$toast = toast

    const reportUiError = (error, where) => {
      if (!error || error.normalized || /ResizeObserver|dynamically imported module|Loading chunk/.test(String(error.message))) return
      const info = remember({
        status: null, errors: {}, ref: '', request: where || '', at: Date.now(),
        message: `خلل في واجهة الصفحة: ${error.message || error}`,
        hint: 'حدّث الصفحة (Ctrl+F5)، وإن تكرر الخطأ انسخ التفاصيل وأرسلها للدعم.',
        technical: String(error.stack || '').split('\n').slice(0, 3).join('\n')
      })
      toast.error(info.message)
    }
    app.config.errorHandler = (error, instance, where) => {
      console.error(error)
      reportUiError(error, `${instance?.$options?.name || ''} ${where}`.trim())
    }
    window.addEventListener('unhandledrejection', (event) => reportUiError(event.reason, 'promise'))
  }
}
