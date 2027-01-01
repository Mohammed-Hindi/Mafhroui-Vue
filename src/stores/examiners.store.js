import { defineStore } from 'pinia'
import api from '@/services/api'

export const useExaminersStore = defineStore('examiners', () => {
  const fetchExaminerPool = async (excludeSupervisorId = null) => {
    const params = excludeSupervisorId ? { exclude_supervisor_id: excludeSupervisorId } : {}
    const { data } = await api.get('/examiners/pool', { params })
    return data
  }

  const createExaminer = async (payload) => {
    const { data } = await api.post('/examiners', payload)
    return data
  }

  return { fetchExaminerPool, createExaminer }
})
