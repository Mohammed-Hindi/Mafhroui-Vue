export const DOCUMENT_TYPES = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'zip', 'rar', 'png', 'jpg', 'jpeg']
export const IMAGE_TYPES = ['png', 'jpg', 'jpeg', 'webp']

const MB = 1024 * 1024
const HIDDEN_PROGRAM = /\.(php\d?|phtml|phar|html?|xhtml|svg|js|mjs|exe|msi|bat|cmd|com|scr|ps1|vbs|jar|sh|apk|lnk|hta|dll)\./i
const OFFICE = ['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx']
const SIGNATURES = {
  pdf: (b) => b.includes('%PDF-'),
  png: (b) => /^(\x89PNG|\xFF\xD8\xFF|RIFF)/.test(b),
  zip: (b) => b.startsWith('PK'),
  rar: (b) => b.startsWith('Rar!'),
  office: (b) => b.startsWith('PK') || b.startsWith('\xD0\xCF\x11\xE0')
}

export const acceptOf = (types) => types.map((t) => `.${t}`).join(',')

const signatureOf = (ext) => SIGNATURES[OFFICE.includes(ext) ? 'office' : IMAGE_TYPES.includes(ext) ? 'png' : ext]

export async function fileProblem(file, types = DOCUMENT_TYPES, maxMb = 10) {
  const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : ''
  if (!types.includes(ext)) return `«${file.name}»: نوعه غير مدعوم. المسموح: ${types.join('، ')}`
  if (HIDDEN_PROGRAM.test(file.name)) return `«${file.name}»: اسمه يحتوي على امتداد برنامج، أعد تسميته ثم ارفعه`
  if (!file.size) return `«${file.name}»: الملف فارغ`
  if (file.size > maxMb * MB) return `«${file.name}»: حجمه ${(file.size / MB).toFixed(1)}MB والحد الأقصى ${maxMb}MB`

  let head
  try {
    head = String.fromCharCode(...new Uint8Array(await file.slice(0, 1024).arrayBuffer()))
  } catch {
    return `«${file.name}»: تعذّرت قراءته من جهازك، ربما نُقل أو حُذف. اختره من جديد`
  }
  return signatureOf(ext)(head) ? '' : `«${file.name}»: محتواه لا يطابق امتداده .${ext}`
}
