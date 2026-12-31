<template>
  <div class="dash hd-page">
    <EmptyState v-if="!loading && !tasks.length" title="لا توجد مهام مسندة لك" description="عندما ترسل لك الإدارة العامة أو لجنة الإشراف مهمة ستظهر هنا مع مرفقاتها." />
    <TaskBoard
      v-else
      :loading="loading" :tasks="tasks" can-drag uploads
      :notes-by-task="taskNotes" :notes-loading-by-task="taskNotesLoading"
      @move="onMove" @load-notes="(id) => run(fetchTaskNotes(id))" @add-note="({ id, note }) => run(addTaskNote(id, note))"
    />
  </div>
</template>

<script>
import { mapActions, mapState } from 'pinia'
import EmptyState from '@/components/ui/EmptyState.vue'
import TaskBoard from '@/components/shared/TaskBoard.vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useTeamsStore } from '@/stores/teams.store'

export default {
  name: 'MyTasksPage',

  components: { EmptyState, TaskBoard },

  data() {
    return { tasks: [], loading: true }
  },

  computed: {
    ...mapState(useTeamsStore, ['taskNotes', 'taskNotesLoading']),
    ...mapState(useAuthStore, ['user', 'userRole'])
  },

  async created() {
    const audience = this.userRole === 'supervisor' ? 'supervisors' : 'committee'
    const response = await this.run(api.get('/tasks', { params: { audience, assignee_id: this.user?.id } }))
    this.tasks = response?.data.data || []
    this.loading = false
  },

  methods: {
    ...mapActions(useTeamsStore, ['fetchTaskNotes', 'addTaskNote']),

    run(promise) {
      return promise.catch((err) => { this.$toast?.error(err.normalized?.message) })
    },

    async onMove({ id, status }) {
      const task = this.tasks.find((t) => t.id === id)
      if (!task || task.status === status) return
      const previous = task.status
      task.status = status
      if (!(await this.run(api.patch(`/tasks/${id}/status`, { status })))) task.status = previous
    }
  }
}
</script>
