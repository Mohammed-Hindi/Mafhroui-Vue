import { reportFailure } from '@/utils/reportFailure'
import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import api from '@/services/api'
import { PORTAL_ROLES, STORAGE_KEYS } from '@/utils/constants'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))
  const token = ref(localStorage.getItem('token') || null)
  const isLoading = ref(false)
  const error = ref('')

  const isAuthenticated = computed(() => !!token.value)
  const userRole = computed(() => user.value?.role || null)
  const userName = computed(() => user.value?.name || '')
  const userEmail = computed(() => user.value?.email || '')
  const canReviewProposals = computed(() => {
    const level = user.value?.abilities?.proposals
    if (level) return level === 'full'
    return user.value?.role !== 'supervisor'
  })
  const usesPortal = computed(() => PORTAL_ROLES.includes(user.value?.role))
  const portalPrefix = computed(() => ({ super_admin: 'super-admin', committee: 'committee', supervisor: 'supervisor', student: 'student' })[user.value?.role] || 'committee')
  const avatarSrc = computed(() => {
    const url = user.value?.avatar_url
    if (!url) return ''
    const i = url.indexOf('/storage/')
    return i < 0 ? url : new URL(api.defaults.baseURL).origin + url.slice(i)
  })

  const hasRole = (roles) => {
    if (!roles || !roles.length) return true
    return roles.includes(user.value?.role)
  }

  const homeRoute = computed(() => {
    const role = user.value?.role
    switch (role) {
      case 'super_admin':
        return { name: 'committee-dashboard' }
      case 'committee':
        return { name: 'committee-dashboard' }
      case 'supervisor':
        return { name: 'supervisor-dashboard' }
      case 'student':
        return { name: 'student-dashboard' }
      default:
        return { name: 'login' }
    }
  })

  function persistSession(userData, userToken) {
    user.value = userData
    token.value = userToken
    if (userData) localStorage.setItem('user', JSON.stringify(userData))
    if (userToken) localStorage.setItem('token', userToken)
  }

  const login = async (credentials) => {
    isLoading.value = true
    error.value = ''
    try {
      const response = await api.post('/login', credentials)
      persistSession(response.data.user, response.data.token)
      return response.data
    } catch (err) {
      error.value = err.normalized?.message || 'حدث خطأ أثناء تسجيل الدخول.'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const checkInvite = async (inviteToken) => {
    const { data } = await api.get(`/invite/${inviteToken}`)
    return data.status
  }

  const acceptInvite = async (inviteToken, credentials) => {
    isLoading.value = true
    error.value = ''
    try {
      const response = await api.post(`/invite/${inviteToken}/accept`, credentials)
      persistSession(response.data.user, response.data.token)
      return response.data
    } catch (err) {
      error.value = err.normalized?.message || 'تعذر تعيين كلمة المرور.'
      throw err
    } finally {
      isLoading.value = false
    }
  }
  const consumeMagicLogin = async (magicToken) => {
    isLoading.value = true
    error.value = ''
    try {
      const response = await api.post(`/magic-login/${magicToken}`)
      persistSession(response.data.user, response.data.token)
      return response.data
    } catch (err) {
      error.value = err.normalized?.message || 'رابط الدخول غير صالح أو منتهي الصلاحية.'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const changePassword = async (credentials) => {
    isLoading.value = true
    error.value = ''
    try {
      const response = await api.post('/me/change-password', credentials)
      if (user.value) {
        user.value = { ...user.value, must_change_password: false }
        localStorage.setItem('user', JSON.stringify(user.value))
      }
      return response.data
    } catch (err) {
      error.value = err.normalized?.message || 'تعذر تحديث كلمة المرور.'
      throw err
    } finally {
      isLoading.value = false
    }
}

  const forgotPassword = async (email) => {
    isLoading.value = true
    error.value = ''
    try {
      const response = await api.post('/forgot-password', { email })
      return response.data
    } catch (err) {
      error.value = err.normalized?.message || 'تعذّر إرسال رابط إعادة التعيين.'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const fetchCurrentUser = async () => {
    if (!token.value) return null
    try {
      const response = await api.get('/me')
      user.value = response.data
      localStorage.setItem('user', JSON.stringify(response.data))
      return response.data
    } catch (err) {
      if (err.response?.status === 401) {
        user.value = null
        token.value = null
        return null
      }
      reportFailure('تعذّر تحديث بيانات حسابك')(err)
      return user.value
    }
  }

  const updateProfile = async (payload) => {
    const { data } = await api.patch('/me', payload)
    user.value = data
    localStorage.setItem('user', JSON.stringify(data))
    return data
  }

  const uploadAvatar = async (file) => {
    const form = new FormData()
    form.append('avatar', file)
    const { data } = await api.post('/me/avatar', form, { headers: { 'Content-Type': 'multipart/form-data' } })
    user.value = { ...user.value, avatar_url: data.avatar_url }
    localStorage.setItem('user', JSON.stringify(user.value))
    return data.avatar_url
  }

  const logout = async () => {
    try {
      if (token.value) await api.post('/logout')
    } catch (err) {
      reportFailure('خرجت من هذا الجهاز، ولم يُلغَ الدخول على الخادم')(err)
    } finally {
      user.value = null
      token.value = null
      error.value = ''
      localStorage.removeItem('user')
      localStorage.removeItem('token')
      localStorage.removeItem(STORAGE_KEYS.SEMESTER)
      window.location.href = '/login'
    }
  }

  return {
    user,
    token,
    isLoading,
    error,
    isAuthenticated,
    userRole,
    userName,
    userEmail,
    canReviewProposals,
    usesPortal,
    portalPrefix,
    avatarSrc,
    homeRoute,
    login,
    logout,
    checkInvite,
    acceptInvite,
    consumeMagicLogin,
    changePassword,
    forgotPassword,
    fetchCurrentUser,
    updateProfile,
    uploadAvatar,
    hasRole,
  }
})