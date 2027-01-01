import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ROLES } from '@/utils/constants'
const ProfilePageSupervisor = () => import('@/views/supervisor/ProfilePage.vue')
const TeamsPageSupervisor = () => import('@/views/supervisor/TeamsPage.vue')
const MeetingsPageSupervisor = () => import('@/views/supervisor/MeetingsPage.vue')
const AppointmentsPageSupervisor = () => import('@/views/supervisor/AppointmentsPage.vue')
const EvaluationsPageSupervisor = () => import('@/views/super-admin/EvaluationsPage.vue')
const AssistantPageSupervisor = () => import('@/views/supervisor/AssistantPage.vue')

const ProfilePage = () => import('@/views/supervisor/ProfilePage.vue')
const TeamsPage = () => import('@/views/supervisor/TeamsPage.vue')
const TasksPage = () => import('@/views/supervisor/TasksPage.vue')
const MeetingsPage = () => import('@/views/supervisor/MeetingsPage.vue')
const AppointmentsPage = () => import('@/views/supervisor/AppointmentsPage.vue')
const AssistantPage = () => import('@/views/supervisor/AssistantPage.vue')

export default [
  {
    path: '/supervisor',
    component: DashboardLayout,
    meta: { requiresAuth: true, roles: [ROLES.SUPERVISOR] },
    children: [
      {
        path: '',
        name: 'supervisor-dashboard',
        component: () => import('@/views/super-admin/PortalDashboard.vue'),
        meta: { title: 'الرئيسية' }
      },
      {
        path: 'profile',
        name: 'supervisor-profile',
        component: () => import('@/views/supervisor/PortalProfile.vue'),
        meta: { title: 'الملف التعريفي' }
      },
      {
        path: 'assignments',
        name: 'supervisor-assignments',
        redirect: (to) => ({ name: 'supervisor-tasks', query: to.query })
      },
      {
        path: 'change-password',
        name: 'supervisor-change-password',
        component: () => import('@/views/super-admin/ChangePasswordPage.vue'),
        meta: { title: 'تغيير كلمة المرور' }
      },
      {
        path: 'teams',
        name: 'supervisor-teams',
        component: () => import('@/views/super-admin/GroupsRegister.vue'),
        meta: { fit: 760, title: 'المجموعات' }
      },
      {
        path: 'proposals',
        name: 'supervisor-proposals',
        component: () => import('@/views/super-admin/ProposalsReview.vue'),
        meta: { fit: 760, title: 'المقترحات' }
      },
      {
        path: 'tasks',
        name: 'supervisor-tasks',
        component: () => import('@/views/shared/WorkHub.vue'),
        meta: { fit: 820, title: 'المهام والتواصل' }
      },
      {
        path: 'my-tasks',
        name: 'supervisor-my-tasks',
        redirect: { name: 'supervisor-tasks', query: { tab: 'mine' } }
      },
      {
        path: 'meetings',
        name: 'supervisor-meetings',
        component: MeetingsPageSupervisor,
        meta: { title: 'الاجتماعات' }
      },
      {
        path: 'appointments',
        name: 'supervisor-appointments',
        component: AppointmentsPageSupervisor,
        meta: { title: 'مواعيد المناقشات' }
      },
      {
        path: 'archive-queue',
        name: 'supervisor-archive-queue',
        component: () => import('@/views/super-admin/ArchiveQueue.vue'),
        meta: { title: 'بانتظار الأرشفة' }
      },
      {
        path: 'project-archive',
        name: 'supervisor-project-archive',
        component: () => import('@/views/super-admin/ArchiveBoard.vue'),
        meta: { title: 'أرشيف المشاريع' }
      },
      {
        path: 'progress',
        name: 'supervisor-progress',
        component: () => import('@/views/super-admin/ProgressBoard.vue'),
        meta: { title: 'تقدّم المشاريع' }
      },
      {
        path: 'announcements',
        name: 'supervisor-announcements',
        redirect: { name: 'supervisor-tasks', query: { tab: 'inbox' } }
      },
      {
        path: 'evaluations',
        name: 'supervisor-evaluations',
        component: EvaluationsPageSupervisor,
        meta: { title: 'التقييمات' }
      },
      {
        path: 'evaluations/:teamId(\\d+)',
        name: 'supervisor-evaluation-sheet',
        component: () => import('@/views/super-admin/EvaluationSheet.vue'),
        meta: { title: 'ورقة التقييم' }
      },
      {
        path: 'assistant',
        name: 'supervisor-assistant',
        component: AssistantPageSupervisor,
        meta: { fit: 560, title: 'المساعد الآلي' }
      }
    ]
  }
]
