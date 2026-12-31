import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import api from '@/services/api'

const TYPE_TITLES = {
  task_created: 'مهمة جديدة',
  project_file_uploaded: 'ملف مشروع جديد',
  final_report_uploaded: 'التقرير النهائي',
  task_file_uploaded: 'ملف تسليم جديد',
  discussion_scheduled: 'موعد مناقشة',
  proposal_approved: 'تم اعتماد المقترح',
  proposal_rejected: 'تم رفض المقترح',
  meeting: 'اجتماع جديد',
  meeting_reminder: 'تذكير باجتماع',
  announcement: 'إعلان جديد',
  admin_announcement: 'إعلان جديد',
  admin_file: 'ملف جديد',
  admin_rating: 'تقييم جديد',
  final_report_reviewed: 'مراجعة التقرير النهائي',
  proposal_submitted: 'مقترح جديد',
  ticket: 'رد على شكوى',
  evaluation_corrected: 'تعديل على تقييمك',
  archive_approval: 'موافقة على الأرشفة',
  project_archived: 'أرشفة المشروع',
  message_failed: 'رسالة لم تصل'
}

const TASKS = { student: { name: 'student-tasks' }, supervisor: { name: 'supervisor-tasks', query: { tab: 'mine' } }, committee: { name: 'committee-assignments', query: { tab: 'mine' } }, super_admin: { name: 'committee-assignments', query: { tab: 'tasks' } } }
const INBOX = { student: { name: 'student-announcements' }, supervisor: { name: 'supervisor-tasks', query: { tab: 'inbox' } }, committee: { name: 'committee-assignments', query: { tab: 'inbox' } }, super_admin: { name: 'committee-assignments', query: { tab: 'sent' } } }
const PROPOSALS = { student: { name: 'student-proposal' }, supervisor: { name: 'supervisor-proposals' }, committee: { name: 'committee-proposals' }, super_admin: { name: 'committee-proposals' } }
const MEETINGS = { student: { name: 'student-meetings' }, supervisor: { name: 'supervisor-meetings' } }
const DISCUSSIONS = { supervisor: { name: 'supervisor-appointments' }, committee: { name: 'committee-appointments' }, super_admin: { name: 'committee-appointments' } }
const TICKETS = { student: { name: 'student-tickets' }, committee: { name: 'committee-tickets' }, super_admin: { name: 'committee-tickets' } }
const REPORTS = { student: { name: 'student-proposal' }, supervisor: { name: 'supervisor-archive-queue' }, committee: { name: 'committee-archive-queue' }, super_admin: { name: 'committee-archive-queue' } }
const ARCHIVE = { student: { name: 'student-proposal' }, supervisor: { name: 'supervisor-project-archive' }, committee: { name: 'committee-project-archive' }, super_admin: { name: 'committee-project-archive' } }

const EVALUATIONS = { supervisor: { name: 'supervisor-evaluations' }, committee: { name: 'committee-evaluations' }, super_admin: { name: 'committee-evaluations' } }

const TARGETS = {
  evaluation_corrected: EVALUATIONS,
  task_created: TASKS, task_file_uploaded: TASKS,
  announcement: INBOX, admin_announcement: INBOX, admin_file: INBOX, admin_rating: INBOX,
  proposal_approved: PROPOSALS, proposal_rejected: PROPOSALS, proposal_submitted: PROPOSALS, proposal_review: PROPOSALS,
  meeting: MEETINGS, meeting_reminder: MEETINGS, discussion_scheduled: DISCUSSIONS, ticket: TICKETS,
  final_report_uploaded: REPORTS, final_report_reviewed: REPORTS, report_review: REPORTS, archive_approval: REPORTS, project_archived: ARCHIVE
}

export const notificationTarget = (type, role) => TARGETS[type]?.[role] || null

export const useNotificationsStore = defineStore('notifications', () => {
  const items = ref([])
  const isLoading = ref(false)
  const error = ref(null)

  const unreadCount = computed(() => items.value.filter((n) => !n.is_read).length)
  const hasUnread = computed(() => unreadCount.value > 0)
  const latest = computed(() => items.value.slice(0, 6))

  const mapItem = (n) => ({ ...n, title: TYPE_TITLES[n.type] || 'إشعار' })

  const fetchNotifications = async () => {
    isLoading.value = true
    error.value = null
    try {
      const { data } = await api.get('/notifications')
      items.value = (data.data || data).map(mapItem)
      return items.value
    } catch (err) {
      error.value = err.normalized?.message || 'تعذّر تحميل الإشعارات'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const markAsRead = async (id) => {
    const item = items.value.find((n) => n.id === id)
    if (!item || item.is_read) return
    item.is_read = true
    try {
      await api.post(`/notifications/${id}/read`)
    } catch (err) {
      item.is_read = false
      throw err
    }
  }

  const markAllAsRead = async () => {
    const previouslyUnread = items.value.filter((n) => !n.is_read)
    items.value.forEach((n) => { n.is_read = true })
    try {
      await api.post('/notifications/read-all')
    } catch (err) {
      previouslyUnread.forEach((n) => { n.is_read = false })
      throw err
    }
  }

  return {
    items,
    isLoading,
    error,
    unreadCount,
    hasUnread,
    latest,
    fetchNotifications,
    markAsRead,
    markAllAsRead
  }
})
