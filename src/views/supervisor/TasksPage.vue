<template>
  <div class="dash svt-page">
    <SkeletonLoader v-if="!teamsLoaded && !myTeams.length" variant="cards" :rows="3" />
    <EmptyState
      v-else-if="!myTeams.length"
      :icon="UsersIcon"
      title="لا توجد فرق مُسندة إليك"
      description="عند إسناد مجموعات إليك من لجنة الإشراف ستظهر هنا مهامها وتفاعل طلابها."
    />

    <section v-else class="dash-card">
      <div class="dash-card-head">
        <div class="wh-title">
          <h3>{{ view === 'tasks' ? 'مهام' : 'تفاعل طلاب' }} {{ selectedTeam ? teamTitle(selectedTeam) : '' }}</h3>
          <p v-if="selectedTeam?.projectName">{{ selectedTeam.projectName }}</p>
        </div>
        <div v-if="view === 'tasks'" class="wh-actions">
          <button type="button" class="pbtn is-outline" @click="$refs.board.openArchive()"><Archive :size="16" /> الأرشيف</button>
          <button type="button" class="pbtn is-green" @click="$refs.board.openCreate()"><Plus :size="16" /> مهمة جديدة</button>
        </div>
      </div>

      <div class="gr-filters">
        <label class="gr-search">
          <Search :size="16" />
          <input v-model.trim="q" type="search" :placeholder="view === 'tasks' ? 'بحث في مهام المجموعة…' : 'بحث باسم الطالب أو رقمه الجامعي…'">
        </label>
        <FilterSelect :model-value="selectedTeamId" aria-label="الشعبة" :options="teamOptions" @update:model-value="pickTeam" />
        <FilterSelect :model-value="view" aria-label="طريقة العرض" :options="views" @update:model-value="setView" />
        <FilterSelect v-model="who" aria-label="المكلّف" :placeholder="view === 'tasks' ? 'كل المكلّفين' : 'كل الطلاب'" include-placeholder-option :options="whoOptions" />
        <FilterSelect v-model="sort" aria-label="الترتيب" :options="sortOptions" />
      </div>

      <div v-if="view === 'engagement'" class="wh-table">
        <div class="gr-table-wrap">
          <table class="gr-table sh-table">
            <thead>
              <tr>
                <th>الطالب</th>
                <th>الرقم الجامعي</th>
                <th>المهام الموكلة</th>
                <th>المنجزة</th>
                <th>المتبقية</th>
                <th>نسبة الإنجاز</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in engagement" :key="s.id" class="gr-row">
                <td class="pt-strong">{{ s.name }}</td>
                <td class="mono">{{ s.uid }}</td>
                <td>{{ s.total }}</td>
                <td>{{ s.done }}</td>
                <td>{{ s.total - s.done }}</td>
                <td class="sh-progress">
                  <span class="gr-progress"><span :class="level(s.pct)" :style="{ width: s.pct + '%' }" /></span>
                  <span class="gr-pct">{{ s.pct }}%</span>
                </td>
              </tr>
              <tr v-if="!engagement.length"><td colspan="6" class="gr-empty">لا يوجد طلاب في هذه المجموعة</td></tr>
            </tbody>
          </table>
        </div>
        <div class="gr-sumbar">
          <span>الطلاب: {{ group.students }}</span>
          <span>مهام المجموعة: {{ group.tasks }}</span>
          <span>المنجزة: {{ group.done }}</span>
          <span>متوسط إنجاز الطلاب: {{ group.avg }}%</span>
        </div>
      </div>

      <TaskBoard
        v-else
        ref="board"
        class="wh-board"
        variant="tk"
        hide-toolbar
        :tasks="shownTasks"
        :loading="tasksLoading"
        :can-create="true"
        :members="selectedTeam?.members || []"
        :can-drag="false"
        :can-delete="true"
        :trashed-tasks="trashedTasks"
        :trashed-loading="trashedTasksLoading"
        :restoring-id="restoringId"
        :force-deleting-id="forceDeletingId"
        :notes-by-task="taskNotes"
        :notes-loading-by-task="taskNotesLoading"
        @create="onCreate"
        @archive="onArchive"
        @update="onUpdate"
        @open-archive="onOpenArchive"
        @restore="onRestore"
        @force-delete="onForceDelete"
        @load-notes="onLoadNotes"
        @add-note="onAddNote"
      />
    </section>
  </div>
</template>

<script>
import { mapState, mapActions } from 'pinia'
import { markRaw } from 'vue'
import { Archive, Plus, Search, Users } from 'lucide-vue-next'
import TaskBoard from '@/components/shared/TaskBoard.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { level } from '@/utils/progressData'
import { useTeamsStore } from '@/stores/teams.store'
import { useAuthStore } from '@/stores/auth.store'
import { toFormData } from '@/services/files'

export default {
  name: 'SupervisorTasksPage',

  components: { Archive, EmptyState, FilterSelect, Plus, Search, TaskBoard },

  data() {
    return {
      UsersIcon: markRaw(Users),
      selectedTeamId: null,
      view: 'tasks',
      q: '',
      who: '',
      sort: 'newest',
      restoringId: null,
      forceDeletingId: null
    }
  },

  computed: {
    ...mapState(useTeamsStore, ['teamsForDisplay', 'teamsLoaded', 'tasks', 'tasksLoading', 'trashedTasks', 'trashedTasksLoading', 'taskNotes', 'taskNotesLoading']),
    ...mapState(useAuthStore, ['user']),

    myTeams() {
      return this.teamsForDisplay.filter((t) => t.supId === this.user?.id)
    },

    selectedTeam() {
      return this.myTeams.find((t) => String(t.id) === String(this.selectedTeamId)) || null
    },

    teamOptions() {
      return this.myTeams.map((t) => ({ value: t.id, label: this.teamTitle(t) }))
    },

    views() {
      return [
        { value: 'tasks', label: 'عرض المهام' },
        { value: 'engagement', label: 'تفاعل الطلاب' }
      ]
    },

    whoOptions() {
      const opts = []
      if (this.view === 'tasks') opts.push({ value: 'team', label: 'مهام المجموعة (بلا مكلّفين)' })
      for (const m of this.selectedTeam?.members || []) opts.push({ value: String(m.id), label: m.name })
      return opts
    },

    sortOptions() {
      return this.view === 'tasks'
        ? [
            { value: 'newest', label: 'الأحدث أولًا' },
            { value: 'oldest', label: 'الأقدم أولًا' },
            { value: 'title', label: 'العنوان أبجديًا' }
          ]
        : [
            { value: 'name', label: 'الاسم أبجديًا' },
            { value: 'high', label: 'الأعلى إنجازًا' },
            { value: 'low', label: 'الأقل إنجازًا' }
          ]
    },

    shownTasks() {
      const q = this.q.toLowerCase()
      const list = this.tasks.filter((t) => {
        const assignees = t.assignees || []
        if (this.who === 'team' && assignees.length) return false
        if (this.who && this.who !== 'team' && !assignees.some((a) => String(a.id) === this.who)) return false
        if (!q) return true
        const hay = `${t.title || ''} ${t.description || ''} ${assignees.map((a) => a.name).join(' ')}`.toLowerCase()
        return hay.includes(q)
      })
      const byDate = (a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
      if (this.sort === 'oldest') return [...list].sort(byDate)
      if (this.sort === 'title') return [...list].sort((a, b) => (a.title || '').localeCompare(b.title || '', 'ar'))
      return [...list].sort((a, b) => -byDate(a, b))
    },

    teamRows() {
      return (this.selectedTeam?.members || []).map((m) => {
        const mine = this.tasks.filter((t) => !(t.assignees || []).length || t.assignees.some((a) => String(a.id) === String(m.id)))
        const done = mine.filter((t) => t.status === 'done').length
        return { ...m, total: mine.length, done, pct: mine.length ? Math.round((done / mine.length) * 100) : 0 }
      })
    },

    engagement() {
      const q = this.q.toLowerCase()
      let rows = this.teamRows.filter((r) => {
        if (this.who && this.who !== 'team' && String(r.id) !== this.who) return false
        if (!q) return true
        return `${r.name} ${r.uid}`.toLowerCase().includes(q)
      })
      if (this.sort === 'high') return [...rows].sort((a, b) => b.pct - a.pct)
      if (this.sort === 'low') return [...rows].sort((a, b) => a.pct - b.pct)
      return [...rows].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'))
    },

    group() {
      const rows = this.teamRows
      return {
        students: rows.length,
        tasks: this.tasks.length,
        done: this.tasks.filter((t) => t.status === 'done').length,
        avg: rows.length ? Math.round(rows.reduce((n, r) => n + r.pct, 0) / rows.length) : 0
      }
    }
  },

  async created() {
    await this.fetchTeams()
    if (this.myTeams.length) {
      this.selectedTeamId = this.myTeams[0].id
      await this.loadTasks()
    }
  },

  methods: {
    ...mapActions(useTeamsStore, ['fetchTeams', 'fetchTasks', 'createTask', 'deleteTask', 'updateTask', 'fetchTrashedTasks', 'restoreTask', 'forceDeleteTask', 'fetchTaskNotes', 'addTaskNote']),
    level,

    teamTitle(t) {
      return t.section ? `شعبة ${t.section}` : t.name
    },

    setView(v) {
      if (v === this.view) return
      this.view = v
      this.sort = this.sortOptions[0].value
      if (v === 'engagement' && this.who === 'team') this.who = ''
    },

    async pickTeam(id) {
      const teamId = Number(id)
      if (!teamId || teamId === this.selectedTeamId) return
      this.selectedTeamId = teamId
      this.q = ''
      this.who = ''
      await this.loadTasks()
    },

    async loadTasks() {
      if (!this.selectedTeamId) return
      try {
        await this.fetchTasks(this.selectedTeamId)
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر تحميل المهام')
      }
    },

    async onCreate({ note, files, ...payload }) {
      try {
        const data = await this.createTask(this.selectedTeamId, toFormData(payload, files))
        if (note) await this.addTaskNote((data.data || data).id, note)
        this.$toast?.success('تمت إضافة المهمة')
      } catch (err) {
        this.$toast?.error(err.normalized?.message)
      }
    },

    async onArchive(id) {
      try {
        await this.deleteTask(id)
        this.$toast?.success('تمت أرشفة المهمة')
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر أرشفة المهمة')
      }
    },

    async onUpdate({ id, title, description }) {
      try {
        await this.updateTask(id, { title, description })
        this.$toast?.success('تم حفظ التعديلات')
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر حفظ التعديلات')
      }
    },

    async onOpenArchive() {
      try {
        await this.fetchTrashedTasks(this.selectedTeamId)
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر تحميل الأرشيف')
      }
    },

    async onRestore(id) {
      this.restoringId = id
      try {
        await this.restoreTask(id)
        this.$toast?.success('تم استرجاع المهمة')
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر استرجاع المهمة')
      } finally {
        this.restoringId = null
      }
    },

    async onForceDelete(id) {
      this.forceDeletingId = id
      try {
        await this.forceDeleteTask(id)
        this.$toast?.success('تم حذف المهمة نهائيًا')
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر حذف المهمة')
      } finally {
        this.forceDeletingId = null
      }
    },

    async onLoadNotes(id) {
      try {
        await this.fetchTaskNotes(id)
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر تحميل الملاحظات')
      }
    },

    async onAddNote({ id, note }) {
      try {
        await this.addTaskNote(id, note)
        this.$toast?.success('تم حفظ الملاحظة')
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر حفظ الملاحظة')
      }
    }
  }
}
</script>
