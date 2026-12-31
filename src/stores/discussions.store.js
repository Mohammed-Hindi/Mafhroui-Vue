import { ref } from 'vue'
import { defineStore } from 'pinia'
import api from '@/services/api'

export const useDiscussionsStore = defineStore('discussions', () => {
  const discussions = ref([])
  const discussionsLoading = ref(false)

  const fetchDiscussions = async () => {
    discussionsLoading.value = true
    try {
      const { data } = await api.get('/discussions')
      discussions.value = data.data || data
      return discussions.value
    } finally {
      discussionsLoading.value = false
    }
  }

  return { discussions, discussionsLoading, fetchDiscussions }
})
