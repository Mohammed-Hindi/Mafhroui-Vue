import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import api from '@/services/api'

export const DEGREE_LABELS = { diploma: 'دبلوم', bachelor: 'بكالوريوس' }

export const DEGREE_OPTIONS = [
  { value: 'diploma', label: DEGREE_LABELS.diploma },
  { value: 'bachelor', label: DEGREE_LABELS.bachelor }
]

function mapProject(p) {
  const degree = DEGREE_LABELS[p.specialization?.degree] || ''
  const program = p.specialization?.name || ''

  return {
    id: p.id,
    title: p.name,
    description: p.description,
    dept_name: p.department?.name || '',
    department_id: p.department?.id ?? null,
    program_name: program,
    degree,
    spec: degree ? `${program} "${degree}"` : program,
    team_name: p.team_name || '',
    members: Array.isArray(p.members) ? p.members.join('، ') : '',
    supervisor_name: p.supervisor_name || 'غير محدد',
    date: p.completed_at || '',
    semester: p.term || '',
    video_url: p.video_url || '',
    cover: p.cover_url || p.cover_image_url || ''
  }
}

export const useLandingStore = defineStore('landing', () => {
  const stats = ref(null)
  const statsLoading = ref(false)
  const statsError = ref(null)

  const featured = ref([])
  const featuredTotal = ref(0)
  const featuredLoading = ref(false)
  const featuredError = ref(null)

  const projects = ref([])
  const projectsMeta = ref({ current_page: 1, last_page: 1, total: 0 })
  const projectsLoading = ref(false)
  const projectsError = ref(null)
  const archiveTerms = ref([])

  const currentProject = ref(null)
  const currentProjectLoading = ref(false)
  const currentProjectError = ref(null)

  const departments = ref([])
  const departmentsLoading = ref(false)
  const departmentsError = ref(null)

  const heroStats = computed(() => [
    { key: 'projects', label: 'مشروع', value: stats.value?.projects ?? null },
    { key: 'supervisors', label: 'مشرف', value: stats.value?.supervisors ?? null },
    { key: 'students', label: 'طالب', value: stats.value?.students ?? null }
  ])

  const bannerStats = computed(() => [
    { key: 'departments', label: 'قسم', icon: 'monitor', value: stats.value?.departments ?? null },
    { key: 'teams', label: 'فريق', icon: 'teams', value: stats.value?.teams ?? null },
    { key: 'supervisors', label: 'مشرف', icon: 'users', value: stats.value?.supervisors ?? null },
    { key: 'students', label: 'طالب', icon: 'user', value: stats.value?.students ?? null },
    { key: 'projects', label: 'مشروع', icon: 'briefcase', value: stats.value?.projects ?? null }
  ])

  const hasFeatured = computed(() => featured.value.length > 0)

  const authBrandStats = computed(() => [
    { key: 'projects', label: 'مشروع نشط', value: stats.value?.projects ?? null, suffix: '' },
    { key: 'students', label: 'طالب مسجل', value: stats.value?.students ?? null, suffix: '' },
    { key: 'avg_completion', label: 'متوسط الإنجاز', value: stats.value?.avg_completion ?? null, suffix: '%' }
  ])

  const fetchStats = async () => {
    statsLoading.value = true
    statsError.value = null
    try {
      const { data } = await api.get('/stats')
      stats.value = data
      return data
    } catch (err) {
      statsError.value = err.normalized?.message || 'تعذّر تحميل الإحصائيات'
      throw err
    } finally {
      statsLoading.value = false
    }
  }

  const fetchFeaturedProjects = async () => {
    featuredLoading.value = true
    featuredError.value = null
    try {
      const { data } = await api.get('/projects/featured')
      let rows = data.data || data
      const last = Math.min(data.last_page || 1, 5)
      if (last > 1) {
        const more = await Promise.all(Array.from({ length: last - 1 }, (_, i) => api.get('/projects/featured', { params: { page: i + 2 } })))
        rows = rows.concat(...more.map((r) => r.data.data || []))
      }
      featured.value = rows.map(mapProject)
      featuredTotal.value = data.total ?? featured.value.length
      return featured.value
    } catch (err) {
      featuredError.value = err.normalized?.message || 'تعذّر تحميل المشاريع المميزة'
      throw err
    } finally {
      featuredLoading.value = false
    }
  }

  const fetchArchive = async (params = {}) => {
    projectsLoading.value = true
    projectsError.value = null
    try {
      const { data } = await api.get('/projects/public-archive', {
        params: {
          search: params.search || undefined,
          department_id: params.department_id || undefined,
          degree: params.degree || undefined,
          term_id: params.term_id || undefined,
          page: params.page || 1
        }
      })
      projects.value = (data.data || []).map(mapProject)
      projectsMeta.value = {
        current_page: data.current_page ?? 1,
        last_page: data.last_page ?? 1,
        total: data.total ?? projects.value.length
      }
      if (Array.isArray(data.terms)) archiveTerms.value = data.terms
      return projects.value
    } catch (err) {
      projectsError.value = err.normalized?.message || 'تعذّر تحميل أرشيف المشاريع'
      throw err
    } finally {
      projectsLoading.value = false
    }
  }

  const fetchProjectById = async (id) => {
    currentProjectLoading.value = true
    currentProjectError.value = null
    currentProject.value = null
    try {
      const { data } = await api.get(`/projects/public-archive/${id}`)
      currentProject.value = mapProject(data)
      return currentProject.value
    } catch (err) {
      currentProjectError.value = err.normalized?.message || 'تعذّر تحميل بيانات المشروع'
      throw err
    } finally {
      currentProjectLoading.value = false
    }
  }

  const fetchDepartments = async () => {
    departmentsLoading.value = true
    departmentsError.value = null
    try {
      const { data } = await api.get('/departments/public')
      departments.value = data
      return departments.value
    } catch (err) {
      departmentsError.value = err.normalized?.message || 'تعذّر تحميل الأقسام'
      throw err
    } finally {
      departmentsLoading.value = false
    }
  }

  return {
    stats,
    statsLoading,
    statsError,
    featured,
    featuredTotal,
    featuredLoading,
    featuredError,
    projects,
    projectsMeta,
    projectsLoading,
    projectsError,
    archiveTerms,
    currentProject,
    currentProjectLoading,
    currentProjectError,
    departments,
    departmentsLoading,
    departmentsError,
    heroStats,
    bannerStats,
    hasFeatured,
    authBrandStats,
    fetchStats,
    fetchFeaturedProjects,
    fetchArchive,
    fetchProjectById,
    fetchDepartments
  }
})
