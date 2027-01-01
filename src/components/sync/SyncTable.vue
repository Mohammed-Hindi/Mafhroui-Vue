<template>
  <section class="sy-card">
    <header class="sy-head">
      <nav class="sy-tabs" aria-label="نوع السجلات">
        <button v-for="t in tabs" :key="t.key" type="button" :class="tab === t.key && 'is-active'" @click="open(t.key)">
          {{ t.label }} <span>{{ t.count }}</span>
        </button>
      </nav>
      <label class="sy-search">
        <Search :size="16" />
        <input v-model.trim="q" type="search" placeholder="بحث بالاسم أو الرقم أو الشعبة…">
      </label>
    </header>

    <div class="sy-states" role="group" aria-label="نوع التغيير">
      <button v-for="s in states" :key="s.key" type="button" :class="[`is-${s.key || 'all'}`, state === s.key && 'is-active']" @click="state = s.key">
        {{ s.label }} <b>{{ s.count }}</b>
      </button>
    </div>

    <EmptyState v-if="!rows.length" :icon="Inbox" title="لا توجد سجلات هنا" description="غيّر نوع التغيير أو امسح البحث." />
    <SlideTable v-else :key="`${tab}-${state}-${q}`" :rows="rows" :size="25" :label="activeTab.label">
      <template #default="{ rows: page }">
        <div class="sy-wrap">
          <table class="sy-table">
            <thead>
              <tr v-if="tab === 'students'"><th>الطالب</th><th>الرقم الجامعي</th><th>التخصص</th><th>الشعبة</th><th>المشرف</th><th>الحالة</th><th>التغيير</th></tr>
              <tr v-else-if="tab === 'teams'"><th>المجموعة</th><th>الشعبة</th><th>التخصص</th><th>المشرف</th><th>الأعضاء بعد المزامنة</th><th>الحالة</th></tr>
              <tr v-else><th>المشرف</th><th>الرقم الوظيفي</th><th>البريد</th><th>الشعب</th><th>الحالة</th><th>التغيير</th></tr>
            </thead>
            <tbody>
              <tr v-for="r in page" :key="r.key">
                <template v-if="tab === 'students'">
                  <td class="sy-strong">{{ r.name }}</td>
                  <td class="sy-num">{{ r.number || '—' }}</td>
                  <td>{{ r.specialization || '—' }}</td>
                  <td class="sy-num">{{ r.section || '—' }}</td>
                  <td>{{ r.supervisor || '—' }}</td>
                </template>
                <template v-else-if="tab === 'teams'">
                  <td class="sy-strong">{{ r.name }}</td>
                  <td class="sy-num">{{ r.section }}</td>
                  <td>{{ r.specialization }}</td>
                  <td>{{ r.supervisor || '—' }}<small v-if="r.previous_supervisor" class="sy-old">كان: {{ r.previous_supervisor }}</small></td>
                  <td>
                    <span v-if="r.removed" class="sy-muted">{{ r.members }} عضو</span>
                    <ul v-else class="sy-members">
                      <li v-for="m in r.stay" :key="m.number">{{ m.name }}</li>
                      <li v-for="m in r.join" :key="m.number" class="is-join">{{ m.name }}</li>
                      <li v-for="m in r.leave" :key="m.member_id" class="is-leave" :title="m.reason">{{ m.name }} — {{ m.reason }}</li>
                    </ul>
                  </td>
                </template>
                <template v-else>
                  <td class="sy-strong">{{ r.name }}</td>
                  <td class="sy-num">{{ r.number || '—' }}</td>
                  <td class="sy-num">{{ r.email }}</td>
                  <td class="sy-num">{{ r.sections }}</td>
                </template>
                <td><span :class="['cell-state', STATE_TONE[r.state]]">{{ STATE_LABELS[r.state] }}</span></td>
                <td v-if="tab !== 'teams'">
                  <span v-if="r.note" class="sy-muted">{{ r.note }}</span>
                  <ul v-else-if="r.changes.length" class="sy-changes">
                    <li v-for="c in r.changes" :key="c.field"><b>{{ c.label }}:</b> <s>{{ c.from || 'فارغ' }}</s> ← {{ c.to || 'فارغ' }}</li>
                  </ul>
                  <span v-else class="sy-muted">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </SlideTable>
  </section>
</template>

<script>
import { Inbox, Search } from 'lucide-vue-next'
import EmptyState from '@/components/ui/EmptyState.vue'
import SlideTable from '@/components/ui/SlideTable.vue'

const STATE_LABELS = { added: 'جديد', updated: 'معدّل', restored: 'مُستعاد', removed: 'سيُزال', unchanged: 'بلا تغيير' }
const STATE_TONE = { added: 'is-active', restored: 'is-active', updated: 'is-done', removed: 'is-bad' }

export default {
  name: 'SyncTable',

  components: { EmptyState, Search, SlideTable },

  props: {
    plan: { type: Object, required: true }
  },

  data() {
    return { Inbox, STATE_LABELS, STATE_TONE, tab: 'students', state: '', q: '' }
  },

  computed: {
    removes() {
      return this.plan.remove_missing
    },

    sources() {
      const missing = (item) => ({ ...item, state: 'removed', removed: true, changes: [] })
      const emptied = this.plan.teams.items.map((t) => (t.state === 'emptied' ? { ...t, state: 'removed' } : t))
      return {
        students: [
          ...this.plan.students,
          ...(this.removes ? this.plan.removed_students.map((s) => ({ ...missing(s), note: s.linked ? 'يُؤرشف لأن له بيانات مشروع' : 'يُحذف حسابه' })) : [])
        ],
        teams: [...emptied, ...(this.removes ? this.plan.removed_teams.map(missing) : [])],
        supervisors: this.plan.supervisors
      }
    },

    tabs() {
      return [
        { key: 'students', label: 'الطلاب' },
        { key: 'teams', label: 'المجموعات' },
        { key: 'supervisors', label: 'المشرفون' }
      ].map((t) => ({ ...t, count: this.sources[t.key].length }))
    },

    activeTab() {
      return this.tabs.find((t) => t.key === this.tab)
    },

    states() {
      const items = this.sources[this.tab]
      const counts = items.reduce((all, i) => ({ ...all, [i.state]: (all[i.state] || 0) + 1 }), {})
      return [{ key: '', label: 'الكل', count: items.length }, ...Object.entries(STATE_LABELS).filter(([key]) => counts[key]).map(([key, label]) => ({ key, label, count: counts[key] }))]
    },

    rows() {
      return this.sources[this.tab]
        .filter((r) => !this.state || r.state === this.state)
        .filter((r) => !this.q || [r.name, r.number, r.section, r.supervisor, r.specialization, ...(r.stay || []).map((m) => m.name), ...(r.join || []).map((m) => m.name)].join(' ').includes(this.q))
        .map((r, i) => ({ ...r, key: `${r.user_id || r.team_id || r.number || r.section}-${i}` }))
    }
  },

  methods: {
    open(tab) {
      this.tab = tab
      this.state = ''
    }
  }
}
</script>
