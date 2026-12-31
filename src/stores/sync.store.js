import { ref } from 'vue'
import { defineStore } from 'pinia'
import api from '@/services/api'
import { remember } from '@/utils/errorDetails'

async function readable(file) {
  try {
    return new File([await file.arrayBuffer()], file.name, { type: file.type })
  } catch {
    const error = new Error(file.name)
    error.normalized = remember({
      status: null, errors: {}, ref: '', technical: '', request: '', at: Date.now(),
      message: `تعذّرت قراءة «${file.name}» من جهازك: الملف مفتوح في برنامج آخر أو نُقل أو عُدّل بعد اختياره.`,
      hint: 'أغلق الملف في Excel، ثم احذفه من القائمة واختره من جديد.',
    })
    throw error
  }
}

function saveBlob(response, fallback) {
  const header = response.headers['content-disposition'] || ''
  const name = decodeURIComponent(/filename\*=utf-8''([^;]+)/i.exec(header)?.[1] || '') || /filename="?([^";]+)"?/i.exec(header)?.[1] || fallback
  const url = URL.createObjectURL(response.data)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  return name
}

export const useSyncStore = defineStore('sync', () => {
  const history = ref([])

  const fetchHistory = async () => {
    const { data } = await api.get('/sync/history')
    history.value = data.data
  }

  const preview = async (files) => {
    const form = new FormData()
    for (const file of files) form.append('files[]', await readable(file))
    const { data } = await api.post('/sync/preview', form)
    return data
  }

  const plan = async (token, options) => (await api.post(`/sync/${token}/plan`, options)).data

  const confirm = async (token, options, fingerprint) => {
    const { data } = await api.post(`/sync/${token}/confirm`, { ...options, fingerprint })
    await fetchHistory()
    return data
  }

  const revert = async (id) => {
    const { data } = await api.post(`/sync/${id}/revert`)
    await fetchHistory()
    return data
  }

  const exportFiles = async (specializationIds = null) => {
    const response = await api.get('/teams/export', {
      params: specializationIds ? { specialization_ids: specializationIds } : {},
      responseType: 'blob',
      timeout: 120000,
    })
    return saveBlob(response, 'masar.xlsx')
  }

  return { history, fetchHistory, preview, plan, confirm, revert, exportFiles }
})
