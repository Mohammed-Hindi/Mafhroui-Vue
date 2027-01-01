<template>
  <div class="wh">
    <nav class="wh-bar" aria-label="أقسام الصفحة">
      <div v-for="s in sections" :key="s.key" class="wh-group" role="group" :aria-label="s.label">
        <span class="wh-group-name">{{ s.label }}</span>
        <button v-for="t in s.tabs" :key="t.key" type="button" :aria-pressed="tab === t.key" :class="tab === t.key && 'is-active'" @click="open(t.key)">
          {{ t.label }} <span v-if="t.count">{{ t.count }}</span>
        </button>
      </div>
    </nav>
    <FilterSelect :model-value="tab" class="wh-pick" aria-label="القسم" @change="open(String($event))">
      <optgroup v-for="s in sections" :key="s.key" :label="s.label">
        <option v-for="t in s.tabs" :key="t.key" :value="t.key">{{ t.label }}{{ t.count ? ` (${t.count})` : '' }}</option>
      </optgroup>
    </FilterSelect>

    <SkeletonLoader v-if="!tab" variant="cards" :rows="4" />
    <KeepAlive v-else>
      <component :is="current.view" :key="tab" v-bind="current.props" />
    </KeepAlive>
  </div>
</template>

<script>
import FilterSelect from '@/components/ui/FilterSelect.vue'
import { reportRejected } from '@/utils/reportFailure'
import { markRaw } from 'vue'
import { mapState } from 'pinia'
import api from '@/services/api'
import { fetchGroups } from '@/utils/progressData'
import { useAuthStore } from '@/stores/auth.store'
import AnnouncementsDesk from '@/views/super-admin/AnnouncementsDesk.vue'
import BroadcastsWorkspace from '@/views/super-admin/BroadcastsWorkspace.vue'
import MyTasksPage from '@/views/committee/MyTasksPage.vue'
import TasksPage from '@/views/supervisor/TasksPage.vue'
import TasksWorkspace from '@/views/super-admin/TasksWorkspace.vue'

const VIEWS = markRaw({ mine: MyTasksPage, team: TasksPage, tasks: TasksWorkspace, inbox: AnnouncementsDesk, sent: BroadcastsWorkspace })

export default {
  name: 'WorkHub',

  components: { FilterSelect },

  data() {
    return { tab: '', groups: [], openTasks: 0, received: 0 }
  },

  computed: {
    ...mapState(useAuthStore, ['user', 'userRole']),

    isAdmin() {
      return this.userRole === 'super_admin'
    },

    sections() {
      const supervisor = this.userRole === 'supervisor'
      const tasks = [
        !this.isAdmin && { key: 'mine', label: supervisor ? 'من الإدارة' : 'مهامي', count: this.openTasks },
        supervisor && { key: 'team', label: 'حسب المجموعة' },
        { key: 'tasks', label: supervisor ? 'كل المجموعات' : 'كل المهام' }
      ].filter(Boolean)
      const announcements = [
        !this.isAdmin && { key: 'inbox', label: 'الواردة', count: this.received },
        { key: 'sent', label: 'المرسلة' }
      ].filter(Boolean)
      return [
        { key: 'tasks', label: 'المهام', tabs: tasks },
        { key: 'announcements', label: 'الإعلانات والملفات', tabs: announcements }
      ]
    },

    current() {
      const props = { tasks: { groups: this.groups }, sent: { groups: this.groups, type: 'announcement' } }
      return { view: VIEWS[this.tab], props: props[this.tab] || {} }
    }
  },

  watch: {
    '$route.query.tab'(tab) {
      if (tab && tab !== this.tab && this.isAllowed(tab)) this.tab = tab
    }
  },

  async created() {
    fetchGroups().then((groups) => { this.groups = groups }).catch((err) => this.$toast?.error(err.normalized?.message))
    if (!this.isAdmin) await this.loadCounts()
    const asked = this.$route.query.tab
    this.tab = this.isAllowed(asked) ? asked : this.openTasks ? 'mine' : this.userRole === 'supervisor' ? 'team' : 'tasks'
  },

  methods: {
    isAllowed(tab) {
      return this.sections.some((s) => s.tabs.some((t) => t.key === tab))
    },

    async loadCounts() {
      const audience = this.userRole === 'supervisor' ? 'supervisors' : 'committee'
      const [tasks, inbox] = reportRejected('تعذّر تحميل المهام أو الإعلانات', await Promise.allSettled([
        api.get('/tasks', { params: { audience, assignee_id: this.user?.id } }),
        api.get('/announcements')
      ]))
      this.openTasks = (tasks.value?.data?.data || []).filter((t) => t.status !== 'done').length
      this.received = (inbox.value?.data || []).length
    },

    open(tab) {
      if (this.tab === tab) return
      this.tab = tab
      this.$router.replace({ query: { tab } }).catch(() => {})
    }
  }
}
</script>
