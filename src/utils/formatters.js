export function formatDate(value) {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(date)
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

export function formatRelativeTime(value) {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000)
  const units = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1]
  ]
  const rtf = new Intl.RelativeTimeFormat('ar-u-nu-latn', { numeric: 'auto' })
  for (const [unit, seconds] of units) {
    if (Math.abs(diffSeconds) >= seconds || unit === 'second') {
      return rtf.format(Math.round(diffSeconds / seconds), unit)
    }
  }
  return '—'
}

export function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '—'
  return new Intl.NumberFormat('ar-EG-u-nu-latn').format(value)
}

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '—'
  const units = ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت']
  let size = Number(bytes)
  let index = 0
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index += 1
  }
  return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

export function truncate(text, length = 60) {
  if (!text) return ''
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text
}

export function initials(fullName) {
  if (!fullName) return '؟'
  return fullName.trim().charAt(0)
}

const HONORIFICS = new Set([
  'أ', 'ا', 'د', 'م', 'ب', 'ام', 'أد', 'المهندس', 'الأستاذ', 'الدكتور', 'دكتور', 'أستاذ', 'أستاذة', 'ماجستير'
])

export function shortName(fullName) {
  if (!fullName) return '؟'
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean)
  const first = parts.find((part) => !HONORIFICS.has(part.replace(/[.،,]/g, '')))
  return first || parts[0] || '؟'
}

export const briefNames = (people, empty = '—') => {
  const names = (people || []).map((p) => p.name)
  if (names.length <= 3) return names.join('، ') || empty
  return `${names.slice(0, 2).map(shortName).join('، ')} و${names.length - 2} آخرون`
}

export function daysCount(n) {
  if (n === 1) return 'يوم'
  if (n === 2) return 'يومين'
  const rest = n % 100
  return `${n} ${rest >= 3 && rest <= 10 ? 'أيام' : rest >= 11 ? 'يومًا' : 'يوم'}`
}

export function daysUntil(value, from = new Date()) {
  const midnight = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.round((midnight(new Date(value)) - midnight(new Date(from))) / 864e5)
}

export function dayLabel(days) {
  if (days <= 0) return 'اليوم'
  return days === 1 ? 'غدًا' : `بعد ${daysCount(days)}`
}
