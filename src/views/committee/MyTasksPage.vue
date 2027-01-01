<template>
  <div class="dash">
    <EmptyState v-if="!loading && !tasks.length" title="لا توجد مهام مسندة لك" description="عندما ترسل لك الإدارة العامة أو لجنة الإشراف مهمة ستظهر هنا مع مرفقاتها." />
    <section v-else class="dash-card">
      <div class="dash-card-head">
        <div class="wh-title">
          <h3>{{ userRole === 'supervisor' ? 'مهام من الإدارة' : 'مهامي' }}</h3>
          <p v-if="!loading">{{ waiting ? `${waiting} بانتظارك من أصل ${tasks.length}` : 'أنجزت كل المهام المسندة لك' }}</p>
        </div>
      </div>
      <div class="gr-filters">
        <label class="gr-search"><Search :size="16" /><input v-model.trim="q" type="search" placeholder="بحث بعنوان المهمة أو وصفها…"></label>
        <FilterSelect v-model="status" aria-label="حالة المهمة" :options="statusOptions" />
        <FilterSelect v-model="sender" aria-label="المرسل" placeholder="كل المرسلين" include-placeholder-option :options="senders" />
        <FilterSelect v-model="sort" aria-label="الترتيب" :options="sortOptions" />
      </div>
      <TaskBoard
        class="wh-board" variant="tk" show-source
        :loading="loading" :tasks="shown" can-drag uploads
        :notes-by-task="taskNotes" :notes-loading-by-task="taskNotesLoading"
        @move="onMove" @load-notes="(id) => run(fetchTaskNotes(id))" @add-note="({ id, note }) => run(addTaskNote(id, note))"
      />
    </section>
  </div>
</template>

<script>
import { mapActions, mapState } from 'pinia'
import { Search } from 'lucide-vue-next'
import EmptyState from '@/components/ui/EmptyState.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import TaskBoard from '@/components/shared/TaskBoard.vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useTeamsStore } from '@/stores/teams.store'

export default {
  name: 'MyTasksPage',

  components: { EmptyState, FilterSelect, Search, TaskBoard },

  data() {
    return {
      tasks: [],
      loading: true,
      q: '',
      status: '',
      sender: '',
      sort: 'newest',
      sortOptions: [
        { value: 'newest', label: 'الأحدث أولًا' },
        { value: 'oldest', label: 'الأقدم أولًا' }
      ]
    }
  },

  computed: {
    ...mapState(useTeamsStore, ['taskNotes', 'taskNotesLoading']),
    ...mapState(useAuthStore, ['user', 'userRole']),

    waiting() {
      return this.tasks.filter((t) => t.status !== 'done').length
    },

    statusOptions() {
      const option = (value, label) => ({ value, label: `${label} (${this.tasks.filter((t) => !value || t.status === value).length})` })
      return [option('', 'كل الحالات'), option('pending', 'قيد الانتظار'), option('in_progress', 'قيد التنفيذ'), option('review', 'مراجعة'), option('done', 'مكتمل')]
    },

    senders() {
      return [...new Set(this.tasks.map((t) => t.created_by?.name).filter(Boolean))]
    },

    shown() {
      const time = (t) => new Date(t.created_at || 0).getTime()
      return this.tasks
        .filter((t) => (!this.status || t.status === this.status) && (!this.sender || t.created_by?.name === this.sender) && (!this.q || `${t.title} ${t.description || ''}`.includes(this.q)))
        .sort((a, b) => (this.sort === 'oldest' ? time(a) - time(b) : time(b) - time(a)))
    }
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
