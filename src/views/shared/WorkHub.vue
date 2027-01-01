<template>
  <div class="wh">
    <nav class="wh-sections" aria-label="أقسام الصفحة">
      <button
        v-for="s in sections" :key="s.key" type="button"
        :class="['wh-section', `is-${s.key}`, section.key === s.key && 'is-active']" :aria-pressed="section.key === s.key"
        @click="open(s.tabs[0].key)"
      >
        <span class="wh-icon"><component :is="s.icon" :size="22" /></span>
        <span class="wh-text"><b>{{ s.label }}</b><small>{{ s.hint }}</small></span>
      </button>
    </nav>

    <nav v-if="section.tabs.length > 1" :class="['wh-tabs', `is-${section.key}`]" role="tablist" :aria-label="section.label">
      <button v-for="t in section.tabs" :key="t.key" type="button" role="tab" :aria-selected="tab === t.key" :class="tab === t.key && 'is-active'" @click="open(t.key)">
        {{ t.label }} <span v-if="t.count">{{ t.count }}</span>
      </button>
    </nav>

    <SkeletonLoader v-if="!tab" variant="cards" :rows="4" />
    <KeepAlive v-else>
      <component :is="current.view" :key="tab" v-bind="current.props" />
    </KeepAlive>
  </div>
</template>

<script>
import { reportRejected } from '@/utils/reportFailure'
import { markRaw } from 'vue'
import { mapState } from 'pinia'
import { ListTodo, Megaphone } from 'lucide-vue-next'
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
        !this.isAdmin && { key: 'mine', label: supervisor ? 'مهام من الإدارة' : 'مهامي', count: this.openTasks },
        supervisor && { key: 'team', label: 'مهام كل مجموعة' },
        { key: 'tasks', label: supervisor ? 'كل المجموعات والإرسال' : 'كل المهام والإرسال' }
      ].filter(Boolean)
      const announcements = [
        !this.isAdmin && { key: 'inbox', label: 'الواردة', count: this.received },
        { key: 'sent', label: 'المرسلة' }
      ].filter(Boolean)
      return [
        {
          key: 'tasks', label: 'المهام', icon: markRaw(ListTodo), tabs: tasks,
          hint: this.isAdmin ? 'إرسال المهام ومتابعة إنجازها' : this.openTasks ? `مهام بانتظارك: ${this.openTasks}` : 'لا مهام بانتظارك'
        },
        {
          key: 'announcements', label: 'الإعلانات والملفات', icon: markRaw(Megaphone), tabs: announcements,
          hint: this.isAdmin ? 'رسائل وملفات للاطلاع، بلا تسليم' : this.received ? `رسائل وصلتك: ${this.received}` : 'لا رسائل واردة'
        }
      ]
    },

    section() {
      return this.sections.find((s) => s.tabs.some((t) => t.key === this.tab)) || this.sections[0]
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

<style scoped>
.wh { display: flex; flex-direction: column; gap: 16px; }
.wh-sections { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.wh-section { --tone: var(--ucas-blue); display: flex; align-items: center; gap: 14px; padding: 16px 18px; border-radius: 4px; text-align: start; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); transition: background-color .25s ease, box-shadow .25s ease; }
.wh-section.is-announcements { --tone: var(--color-success); }
.wh-section:hover { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 45%, transparent); }
.wh-section.is-active { background: color-mix(in srgb, var(--tone) 7%, var(--color-surface)); box-shadow: inset -4px 0 0 var(--tone), inset 0 0 0 1px color-mix(in srgb, var(--tone) 40%, transparent); }
.wh-section:focus-visible { outline: 2px solid var(--tone); outline-offset: 2px; }
.wh-icon { display: grid; flex: none; place-items: center; width: 46px; height: 46px; border-radius: 4px; color: var(--tone); background: color-mix(in srgb, var(--tone) 11%, var(--color-surface)); transition: background-color .25s ease, color .25s ease; }
.is-active .wh-icon { color: var(--color-surface); background: var(--tone); }
.wh-text { min-width: 0; }
.wh-text b { display: block; font-size: 16px; font-weight: 800; color: var(--color-text-900); }
.wh-text small { font-size: 13px; color: var(--color-text-600); }

.wh-tabs { --tone: var(--ucas-blue); display: flex; gap: 4px; overflow-x: auto; border-bottom: 1px solid var(--color-border); }
.wh-tabs.is-announcements { --tone: var(--color-success); }
.wh-tabs button { display: inline-flex; align-items: center; gap: 8px; height: 44px; padding-inline: 16px; font-size: 14px; font-weight: 700; white-space: nowrap; color: var(--color-text-600); transition: color .2s ease, box-shadow .2s ease; }
.wh-tabs button:hover { color: var(--color-text-900); }
.wh-tabs button.is-active { color: var(--tone); box-shadow: inset 0 -3px 0 var(--tone); }
.wh-tabs span { min-width: 22px; padding: 1px 6px; border-radius: 4px; font-size: 12px; text-align: center; font-variant-numeric: tabular-nums; color: var(--color-surface); background: var(--tone); }

@media (max-width: 639.98px) {
  .wh-section { flex-direction: column; align-items: flex-start; gap: 10px; padding: 14px; }
  .wh-text b { font-size: 14.5px; }
}
</style>
