const RECENT_LIMIT = 20
const MATCH_WINDOW = 60000
const FALLBACK_WINDOW = 2500

const recent = []

const STATUS_REASONS = {
  400: ['رفض الخادم الطلب لأن صيغته غير صحيحة.', 'حدّث الصفحة ثم أعد المحاولة.'],
  401: ['انتهت جلسة الدخول.', 'سجّل الدخول من جديد.'],
  403: ['ليست لديك صلاحية لتنفيذ هذا الإجراء.', 'تواصل مع الإدارة العامة إن كنت تحتاج هذه الصلاحية.'],
  404: ['العنصر أو العنوان المطلوب غير موجود على الخادم.', 'حدّث الصفحة ثم أعد المحاولة.'],
  408: ['استغرق الطلب وقتًا أطول من المسموح.', 'أعد المحاولة.'],
  413: ['حجم الملفات المرفوعة أكبر من الحد المسموح على الخادم.', 'قلّل الحجم أو ارفع الملفات على دفعات.'],
  419: ['انتهت صلاحية الجلسة.', 'حدّث الصفحة ثم أعد المحاولة.'],
  429: ['محاولات كثيرة خلال وقت قصير.', 'انتظر دقيقة ثم أعد المحاولة.'],
  500: ['توقفت العملية بسبب خلل في الخادم لم يُرسل تفاصيله.', 'راجع سجل الخادم في وقت حدوث الخطأ.'],
  502: ['خدمة المنصة على الخادم متوقفة أو يُعاد تشغيلها.', 'أعد المحاولة بعد دقيقة.'],
  503: ['المنصة تحت الصيانة أو الخادم مشغول.', 'أعد المحاولة بعد دقائق.'],
  504: ['لم يُكمل الخادم العملية ضمن المهلة المسموحة.', 'قد تكون العملية اكتملت: حدّث الصفحة وتأكد قبل إعادة المحاولة.'],
}

function networkReason(error) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return ['جهازك غير متصل بالإنترنت.', 'تحقق من الاتصال ثم أعد المحاولة.']
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    const seconds = Math.round((error.config?.timeout || 0) / 1000)
    return [`لم يرد الخادم خلال ${seconds} ثانية.`, 'قد تكون العملية اكتملت: حدّث الصفحة وتأكد قبل إعادة المحاولة.']
  }
  if (error.code === 'ERR_CANCELED') return ['أُلغي الطلب قبل اكتماله.', 'أعد المحاولة.']
  if (error.code === 'ERR_NETWORK' && typeof FormData !== 'undefined' && error.config?.data instanceof FormData) {
    return ['لم يصل الملف إلى الخادم: انقطع الاتصال، أو عُدّل الملف على جهازك بعد اختياره.', 'أغلق الملف في Excel إن كان مفتوحًا، وأعد اختياره، ثم حاول مجددًا.']
  }
  if (error.code === 'ERR_NETWORK') return ['تعذّر الوصول إلى خادم المنصة: انقطع الاتصال أو الخادم متوقف.', 'تحقق من اتصالك بالإنترنت ثم أعد المحاولة.']
  return [`خلل في الصفحة قبل إرسال الطلب: ${error.message}`, 'حدّث الصفحة ثم أعد المحاولة.']
}

export function normalizeError(error) {
  const { response, config } = error
  const data = response?.data && typeof response.data === 'object' ? response.data : {}
  const status = response?.status ?? null
  const [reason, defaultHint] = response
    ? STATUS_REASONS[status] || [`رفض الخادم الطلب برمز HTTP ${status}.`, 'حدّث الصفحة ثم أعد المحاولة.']
    : networkReason(error)

  return remember({
    status,
    message: data.message || reason,
    errors: data.errors || {},
    hint: data.hint || (data.message ? '' : defaultHint),
    ref: data.ref || '',
    technical: data.technical || '',
    request: config ? `${(config.method || 'get').toUpperCase()} ${config.url || ''}` : '',
    at: Date.now(),
  })
}

export function remember(info) {
  recent.unshift(info)
  recent.length = Math.min(recent.length, RECENT_LIMIT)
  return info
}

export function errorLines(info) {
  const lines = Object.values(info?.errors || {}).flat().filter((l) => typeof l === 'string')
  return [...new Set(lines)].filter((l) => l !== info.message)
}

export function recallError(message) {
  const now = Date.now()
  const exact = recent.find((e) => e.message === message && now - e.at < MATCH_WINDOW)
  if (exact) return { ...exact, cause: '' }
  const last = recent[0]
  if (!last || last.shown || now - last.at > FALLBACK_WINDOW) return null
  last.shown = true
  return { ...last, cause: message?.includes(last.message) ? '' : last.message }
}

export async function readBlobError(error) {
  const data = error.response?.data
  if (typeof Blob === 'undefined' || !(data instanceof Blob)) return
  try {
    error.response.data = JSON.parse(await data.text())
  } catch {
    error.response.data = {}
  }
}

export function describeError(info) {
  return [
    info.message,
    info.cause,
    ...errorLines(info),
    info.hint && `الحل: ${info.hint}`,
    info.ref && `الرمز المرجعي: ${info.ref}`,
    info.status && `HTTP ${info.status}`,
    info.request,
    info.technical,
    new Date(info.at).toLocaleString('en-GB'),
  ].filter(Boolean).join('\n')
}
