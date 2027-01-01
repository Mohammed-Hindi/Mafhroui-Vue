import { ref } from 'vue'
import { defineStore } from 'pinia'
import api from '@/services/api'

export const useUsersStore = defineStore('users', () => {
  const users = ref([])
  const usersLoading = ref(false)
  const usersError = ref(null)

  const fetchUsers = async (role, params = {}) => {
    usersLoading.value = true
    usersError.value = null
    try {
      const { data } = await api.get('/users', { params: { role, ...params } })
      users.value = data.data || data
      return users.value
    } catch (err) {
      usersError.value = err.normalized?.message || 'تعذّر تحميل الأعضاء'
      throw err
    } finally {
      usersLoading.value = false
    }
  }

  const createUser = async (payload) => {
    const { data } = await api.post('/users', payload)
    return data
  }

  const updateUser = async (id, payload) => {
    const { data } = await api.patch(`/users/${id}`, payload)
    const updated = data.data || data
    const index = users.value.findIndex((u) => u.id === id)
    if (index !== -1) users.value[index] = updated
    return updated
  }

  const updateUserStatus = async (id, status, reason = null) => {
    const { data } = await api.patch(`/users/${id}/status`, { status, reason })
    const updated = data.data || data
    const index = users.value.findIndex((u) => u.id === id)
    if (index !== -1) users.value[index] = updated
    return updated
  }

  const deleteUser = async (id, reason) => {
    await api.delete(`/users/${id}`, { data: { reason } })
    users.value = users.value.filter((u) => u.id !== id)
  }

  const trashedUsers = ref([])
  const trashedUsersLoading = ref(false)

  const fetchTrashedUsers = async (role) => {
    trashedUsersLoading.value = true
    try {
      const { data } = await api.get('/users/trashed', { params: { role } })
      trashedUsers.value = data.data || data
      return trashedUsers.value
    } finally {
      trashedUsersLoading.value = false
    }
  }

  const restoreUser = async (id) => {
    const { data } = await api.post(`/users/${id}/restore`)
    const restored = data.data || data
    trashedUsers.value = trashedUsers.value.filter((u) => u.id !== id)
    return restored
  }

  const setUserPassword = async (id) => {
    const { data } = await api.post(`/users/${id}/set-password`)
    return data.password
  }

  const reinviteUser = async (id) => {
    const { data } = await api.post(`/users/${id}/invite`)
    return data
  }

  const fetchRestrictions = async (id) => {
    const { data } = await api.get(`/users/${id}/restrictions`)
    return data.data || data
  }

  const setRestriction = async (id, module, level, reason) => {
    const { data } = await api.post(`/users/${id}/restrictions`, { module, level, reason })
    return data
  }

  const removeRestriction = async (restrictionId) => {
    await api.delete(`/restrictions/${restrictionId}`)
  }

  return {
    users,
    usersLoading,
    usersError,
    fetchUsers,
    createUser,
    updateUser,
    updateUserStatus,
    deleteUser,
    trashedUsers,
    trashedUsersLoading,
    fetchTrashedUsers,
    restoreUser,
    setUserPassword,
    reinviteUser,
    fetchRestrictions,
    setRestriction,
    removeRestriction
  }
})
