import { reportRejected } from '@/utils/reportFailure'
import api from '@/services/api'
import { fetchGroups } from '@/utils/progressData'
import { useUiStore } from '@/stores/ui.store'
import { useAuthStore } from '@/stores/auth.store'

const list = (data) => data?.data || data || []
export const day = (v) => (v ? String(v).slice(0, 10) : '')

export async function loadGroups(fresh = false) {
  const { user } = useAuthStore()
  const groups = (await fetchGroups(fresh)).filter((g) => user?.role !== 'supervisor' || g.sup.id === user.id)
  return groups.map((g) => ({
    id: g.id,
    name: g.section ? `شعبة ${g.section}` : g.name,
    teamName: g.name,
    section: g.section || `#${g.id}`,
    degree: g.degree,
    spec: g.spec,
    specId: g.specId,
    dept: g.dept,
    supId: g.sup.id,
    supName: g.sup.name,
    sup: g.sup,
    project: g.project?.name || 'لم يُسجَّل مشروع',
    description: g.project?.description || '',
    projectId: g.project?.id ?? null,
    projectStatus: g.project?.status || '',
    types: g.project?.types || [],
    type: (g.project?.types || []).join('، '),
    featured: !!g.project?.featured,
    featuredBy: g.project?.featuredBy || '',
    featuredAt: g.project?.featuredAt || '',
    archivedAt: g.project?.archivedAt || '',
    stars: g.project?.stars || { nominations: 0, discussants: 0 },
    done: g.tasksDone,
    tasksTotal: g.tasksTotal,
    percentage: g.percentage,
    members: g.members.map((m) => ({ ...m, uni: m.uid, online: false }))
  }))
}

export async function loadSupervisors(groups = []) {
  const [users, specs] = reportRejected('تعذّر تحميل بعض البيانات', await Promise.allSettled([useAuthStore().user?.role === 'supervisor' ? { data: [] } : api.get('/users', { params: { role: 'supervisor' } }), api.get('/specializations')]))
  const specName = Object.fromEntries(list(specs.value?.data).map((s) => [s.id, s.name]))
  const map = new Map()
  list(users.value?.data).forEach((u) => map.set(u.id, {
    id: u.id, name: u.name, email: u.email, whatsapp: u.whatsapp, employee_number: u.employee_number,
    spec: specName[u.specialization_id] || '', lastActive: u.last_active_at || null
  }))
  groups.forEach((g) => {
    if (g.supId && !map.has(g.supId)) map.set(g.supId, { id: g.supId, name: g.supName, email: g.sup.email, whatsapp: g.sup.whatsapp, spec: g.spec })
    const s = map.get(g.supId)
    if (s && !s.spec) s.spec = g.spec
  })
  return [...map.values()]
}

export function taskState(t) {
  if (t.status === 'done') return 'done'
  return t.due && t.due < day(new Date().toISOString()) ? 'late' : 'open'
}

export function normalizeTasks(raw = []) {
  return raw.map((t) => {
    const task = {
      id: t.id,
      groupId: t.team?.id ?? t.team_id,
      title: t.title,
      assignees: (t.assignees || []).map((a) => a.id),
      assigneeNames: (t.assignees || []).map((a) => a.name),
      issued: day(t.created_at),
      createdAt: t.created_at,
      due: day(t.due_date),
      status: t.status
    }
    return { ...task, state: taskState(task) }
  })
}

export async function loadDashboardStats() {
  const { data } = await api.get('/committee/dashboard-stats')
  return data
}

export async function loadGroupTimeline(groupId) {
  const [tasks, ann] = reportRejected('تعذّر تحميل بعض البيانات', await Promise.allSettled([api.get(`/teams/${groupId}/tasks`), api.get(`/teams/${groupId}/announcements`)]))
  return {
    tasks: list(tasks.value?.data).map((t) => ({ ...t, issued: day(t.created_at), due: day(t.due_date) })),
    announcements: list(ann.value?.data)
  }
}

export async function loadDiscussions() {
  const { data } = await api.get('/discussions')
  return list(data)
}

export const groupGender = (g) => g.members?.[0]?.gender || 'male'

export const groupRegion = (g) => {
  const count = (r) => g.members.filter((m) => m.region === r).length
  return ['gaza', 'middle', 'south'].reduce((best, r) => (count(r) > count(best) ? r : best), 'gaza')
}

export function activeSemesterName() {
  const ui = useUiStore()
  return ui.semesters.find((s) => String(s.id) === String(ui.activeSemesterId))?.name || ui.semesters.find((s) => s.is_current)?.name || 'الفصل الدراسي الحالي'
}

export const COURSES = { diploma: { code: 'DMED 2318', name: 'مشروع تخرج' }, bachelor: { code: 'BMED 4318', name: 'مشروع تخرج' } }
