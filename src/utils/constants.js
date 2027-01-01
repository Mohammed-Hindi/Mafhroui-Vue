export const APP_NAME = 'مسار'
export const APP_DESCRIPTION = 'منصة إدارة مشاريع التخرج'

export const SITE_URL = (import.meta.env.VITE_PUBLIC_URL || 'https://masar.slidd.app').replace(/\/$/, '')

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  COMMITTEE: 'committee',
  SUPERVISOR: 'supervisor',
  STUDENT: 'student'
}

export const PORTAL_ROLES = [ROLES.SUPER_ADMIN, ROLES.COMMITTEE, ROLES.SUPERVISOR, ROLES.STUDENT]

export const ROLE_LABELS = {
  [ROLES.SUPER_ADMIN]: 'الإدارة العامة',
  [ROLES.COMMITTEE]: 'لجنة الإشراف',
  [ROLES.SUPERVISOR]: 'المشرف',
  [ROLES.STUDENT]: 'الطالب'
}

export const ROLE_HOME_ROUTE = {
  [ROLES.SUPER_ADMIN]: '/committee',
  [ROLES.COMMITTEE]: '/committee',
  [ROLES.SUPERVISOR]: '/supervisor',
  [ROLES.STUDENT]: '/student/tasks'
}

export const STORAGE_KEYS = {
  TOKEN: 'gp_token',
  USER: 'gp_user',
  SEMESTER: 'gp_active_semester',
  THEME: 'gp_theme',
  SESSION_ENDED: 'gp_session_ended'
}

export const SIDEBAR_BREAKPOINT = 1024

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100]
export const DEFAULT_PAGE_SIZE = 10

export const LANDING_LINKS = [
  { label: 'الرئيسية', to: { name: 'landing' } },
  { label: 'المشاريع المميّزة', to: { name: 'projects-archive' } },
  { label: 'من نحن', to: { name: 'about' } },
  { label: 'فريق التطوير', to: { name: 'team' } }
]

export const CONTACT = {
  EMAIL: import.meta.env.VITE_CONTACT_EMAIL || 'support@masar.ps',
  PHONE: import.meta.env.VITE_CONTACT_PHONE || '0597 302 452',
  PHONE_RAW: import.meta.env.VITE_CONTACT_PHONE_RAW || '+970597302452',
  ADDRESS: import.meta.env.VITE_CONTACT_ADDRESS || 'فلسطين - غزة'
}

export const PROJECT_TYPES = [
  'تصميم واجهات وتجربة المستخدم (UI/UX)', 'التصميم ثلاثي الأبعاد (3D)', 'موشن جرافيك (2D)', 'الألعاب الرقمية',
  'الواقع الافتراضي (VR)', 'فيلم قصير / وثائقي', 'تصميم وتطوير مواقع'
]
export const isOtherType = (t) => !PROJECT_TYPES.includes(t)

export const PROPOSAL_CHANGES_PREFIX = 'مطلوب تعديل: '

export const DENSE_TABLE_ROLES = [ROLES.SUPER_ADMIN]
