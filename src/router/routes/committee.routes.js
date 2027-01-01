import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ROLES } from '@/utils/constants'
const DashboardPageCommittee = () => import('@/views/committee/DashboardPage.vue')
const TeamsPageCommittee = () => import('@/views/committee/TeamsPage.vue')
const MembersPageCommittee = () => import('@/views/committee/MembersPage.vue')
const ProposalsPageCommittee = () => import('@/views/committee/ProposalsPage.vue')
const ProgressPageCommittee = () => import('@/views/committee/ProgressPage.vue')
const EvaluationsPageCommittee = () => import('@/views/super-admin/EvaluationsPage.vue')
const AssistantPageCommittee = () => import('@/views/committee/AssistantPage.vue')

const DashboardPage = () => import('@/views/committee/DashboardPage.vue')
const TeamsPage = () => import('@/views/committee/TeamsPage.vue')
const MembersPage = () => import('@/views/committee/MembersPage.vue')
const ProposalsPage = () => import('@/views/committee/ProposalsPage.vue')
const ProgressPage = () => import('@/views/committee/ProgressPage.vue')
const AssistantPage = () => import('@/views/committee/AssistantPage.vue')

export default [
  {
    path: '/committee',
    component: DashboardLayout,
    meta: { requiresAuth: true, roles: [ROLES.COMMITTEE, ROLES.SUPER_ADMIN] },
    children: [
      {
        path: '',
        name: 'committee-dashboard',
        component: DashboardPageCommittee,
        meta: { title: 'لوحة التحكم' }
      },
      {
        path: 'teams',
        name: 'committee-teams',
        component: TeamsPageCommittee,
        meta: { fit: 760, title: 'المجموعات' }
      },
      {
        path: 'sync',
        name: 'committee-sync',
        component: () => import('@/views/committee/SyncPage.vue'),
        meta: { title: 'المزامنة والملفات', hideIdentity: true }
      },
      {
        path: 'members',
        name: 'committee-members',
        component: MembersPageCommittee,
        meta: { title: 'إدارة الأعضاء', hideIdentity: true }
      },
      {
        path: 'proposals',
        name: 'committee-proposals',
        component: ProposalsPageCommittee,
        meta: { fit: 760, title: 'المقترحات' }
      },
      {
        path: 'appointments',
        name: 'committee-appointments',
        component: () => import('@/views/super-admin/DiscussionsTools.vue'),
        meta: { title: 'مواعيد المناقشات' }
      },
      {
        path: 'project-archive',
        name: 'committee-project-archive',
        component: () => import('@/views/super-admin/ArchiveBoard.vue'),
        meta: { title: 'أرشيف المشاريع' }
      },
      {
        path: 'archive-queue',
        name: 'committee-archive-queue',
        component: () => import('@/views/super-admin/ArchiveQueue.vue'),
        meta: { title: 'بانتظار الأرشفة' }
      },
      {
        path: 'progress',
        name: 'committee-progress',
        component: ProgressPageCommittee,
        meta: { title: 'نسبة تقدّم المشاريع' }
      },
      {
        path: 'my-tasks',
        name: 'committee-my-tasks',
        redirect: { name: 'committee-assignments', query: { tab: 'mine' } }
      },
      {
        path: 'announcements',
        name: 'committee-announcements',
        redirect: { name: 'committee-assignments', query: { tab: 'inbox' } }
      },
      {
        path: 'evaluations',
        name: 'committee-evaluations',
        component: EvaluationsPageCommittee,
        meta: { title: 'التقييمات' }
      },
      {
        path: 'evaluations/:teamId(\\d+)',
        name: 'committee-evaluation-sheet',
        component: () => import('@/views/super-admin/EvaluationSheet.vue'),
        meta: { title: 'ورقة التقييم' }
      },
      {
        path: 'assignments',
        name: 'committee-assignments',
        component: () => import('@/views/shared/WorkHub.vue'),
        meta: { fit: 820, title: 'المهام والتواصل' }
      },
      {
        path: 'tickets',
        name: 'committee-tickets',
        component: () => import('@/views/super-admin/TicketsPage.vue'),
        meta: { title: 'الشكاوى والملاحظات' }
      },
      {
        path: 'profile',
        name: 'committee-profile',
        component: () => import('@/views/super-admin/ProfilePage.vue'),
        meta: { title: 'بياناتي' }
      },
      {
        path: 'change-password',
        name: 'committee-change-password',
        component: () => import('@/views/super-admin/ChangePasswordPage.vue'),
        meta: { title: 'تغيير كلمة المرور' }
      },
      {
        path: 'assistant',
        name: 'committee-assistant',
        component: AssistantPageCommittee,
        meta: { fit: 560, title: 'المساعد الآلي' }
      }
    ]
  }
]
