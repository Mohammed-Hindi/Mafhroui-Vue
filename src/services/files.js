import api from '@/services/api'

const PATHS = {
  task: (id) => `/task-files/${id}/download`,
  project: (id) => `/project-files/${id}/download`,
  source: (id) => `/final-reports/${id}/source`,
  announcement: (id) => `/announcements/attachments/${id}/download`,
}

export const fileExtension = (name = '') => (name.includes('.') ? name.split('.').pop().toLowerCase() : '')

export const previewKind = (name) => ({ pdf: 'pdf', png: 'image', jpg: 'image', jpeg: 'image' })[fileExtension(name)] || ''

export async function fetchFile(source, file) {
  const { data } = await api.get(PATHS[source](file.id), { responseType: 'blob', timeout: 120000 })
  return data
}

export function saveFile(blob, name) {
  const url = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export function toFormData(fields, files = []) {
  const form = new FormData()
  Object.entries(fields).forEach(([key, value]) => {
    if (Array.isArray(value)) value.forEach((item) => form.append(`${key}[]`, item))
    else if (value !== null && value !== undefined && value !== '') form.append(key, value)
  })
  files.forEach((file) => form.append('files[]', file))
  return form
}
