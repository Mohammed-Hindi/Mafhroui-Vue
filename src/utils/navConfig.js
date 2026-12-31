import {
  LayoutDashboard,
  Users,
  UserPlus,
  ClipboardList,
  ListTodo,
  CalendarDays,
  CalendarClock,
  FileCheck,
  FolderClock,
  TrendingUp,
  Bot,
  Building2,
  Megaphone,
  KeyRound,
  ClipboardCheck,
  LifeBuoy,
  RefreshCw,
  ScrollText
} from 'lucide-vue-next'
import { ROLES } from '@/utils/constants'

export const NAV_ITEMS_BY_ROLE = {
  [ROLES.SUPER_ADMIN]: [
    {
      items: [
        { label: 'الرئيسية', to: '/committee', icon: LayoutDashboard, exact: true }
      ]
    },
    {
      title: 'الأعضاء والهيكل',
      items: [
        { label: 'إدارة الأعضاء', to: '/committee/members', icon: UserPlus },
        { label: 'الهيكل الأكاديمي', to: '/super-admin/structure', icon: Building2 },
        { label: 'المزامنة والملفات', to: '/committee/sync', icon: RefreshCw },
        { label: 'إرسال بيانات الدخول', to: '/super-admin/credentials', icon: KeyRound },
        { label: 'سجلّ الحركات', to: '/super-admin/activity-log', icon: ScrollText }
      ]
    },
    {
      title: 'المشاريع والمناقشات',
      items: [
        { label: 'المجموعات', to: '/committee/teams', icon: Users },
        { label: 'المقترحات', to: '/committee/proposals', icon: ClipboardList },
        { label: 'تقدّم المشاريع', to: '/committee/progress', icon: TrendingUp },
        { label: 'مواعيد المناقشات', to: '/committee/appointments', icon: CalendarClock },
        { label: 'التقييمات', to: '/committee/evaluations', icon: ClipboardCheck },
        { label: 'بانتظار الأرشفة', to: '/committee/archive-queue', icon: FolderClock },
        { label: 'أرشيف المشاريع', to: '/committee/project-archive', icon: FileCheck }
      ]
    },
    {
      title: 'التواصل والدعم',
      items: [
        { label: 'المهام والتواصل', to: '/committee/assignments', icon: Megaphone },
        { label: 'الشكاوى والملاحظات', to: '/committee/tickets', icon: LifeBuoy },
        { label: 'المساعد الآلي', to: '/committee/assistant', icon: Bot }
      ]
    }
  ],

  [ROLES.COMMITTEE]: [
    { label: 'الرئيسية', to: '/committee', icon: LayoutDashboard, exact: true, color: '#005BAA' },
    { label: 'المجموعات', to: '/committee/teams', icon: Users, color: '#A9375C' },
    { label: 'المزامنة والملفات', to: '/committee/sync', icon: RefreshCw },
    { label: 'المقترحات', to: '/committee/proposals', icon: ClipboardList, color: '#F89E32' },
    { label: 'المهام والتواصل', to: '/committee/assignments', icon: Megaphone },
    { label: 'مواعيد المناقشات', to: '/committee/appointments', icon: CalendarClock, color: '#009ADC' },
    { label: 'التقييمات', to: '/committee/evaluations', icon: ClipboardCheck },
    { label: 'بانتظار الأرشفة', to: '/committee/archive-queue', icon: FolderClock },
    { label: 'أرشيف المشاريع', to: '/committee/project-archive', icon: FileCheck, color: '#805C55' },
    { label: 'تقدّم المشاريع', to: '/committee/progress', icon: TrendingUp, color: '#62BB46' },
    { label: 'الشكاوى والملاحظات', to: '/committee/tickets', icon: LifeBuoy },
    { label: 'المساعد الآلي', to: '/committee/assistant', icon: Bot, color: '#233B77' }
  ],

  [ROLES.SUPERVISOR]: [
    { label: 'الرئيسية', to: '/supervisor', icon: LayoutDashboard, exact: true },
    { label: 'المجموعات', to: '/supervisor/teams', icon: Users },
    { label: 'المقترحات', to: '/supervisor/proposals', icon: ClipboardList },
    { label: 'المهام والتواصل', to: '/supervisor/tasks', icon: Megaphone },
    { label: 'مواعيد المناقشات', to: '/supervisor/appointments', icon: CalendarClock },
    { label: 'التقييمات', to: '/supervisor/evaluations', icon: ClipboardCheck },
    { label: 'بانتظار الأرشفة', to: '/supervisor/archive-queue', icon: FolderClock },
    { label: 'أرشيف المشاريع', to: '/supervisor/project-archive', icon: FileCheck },
    { label: 'تقدّم المشاريع', to: '/supervisor/progress', icon: TrendingUp },
    { label: 'الاجتماعات', to: '/supervisor/meetings', icon: CalendarDays },
    { label: 'المساعد الآلي', to: '/supervisor/assistant', icon: Bot }
  ],

  [ROLES.STUDENT]: [
    {
      title: 'أدوات الطالب',
      items: [
        { label: 'المهام', to: '/student/tasks', icon: ListTodo },
        { label: 'المقترحات', to: '/student/proposal', icon: ClipboardList },
        { label: 'الاجتماعات', to: '/student/meetings', icon: CalendarDays },
        { label: 'الإعلانات والملفات', to: '/student/announcements', icon: Megaphone }
      ]
    },
    {
      items: [
        { label: 'الشكاوى والملاحظات', to: '/student/tickets', icon: LifeBuoy },
        { label: 'المساعد الآلي', to: '/student/assistant', icon: Bot }
      ]
    }
  ]
}
