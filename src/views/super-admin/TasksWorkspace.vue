<template>
  <div class="tk">
    <section class="dash-card">
      <div v-if="!isSupervisor" class="dash-card-head">
        <h3>المهام</h3>
        <div class="tk-head-tools">
          <button type="button" class="pbtn is-green" @click="openComposer"><Plus :size="16" /> مهمة جديدة</button>
        </div>
      </div>

      <div :class="isSupervisor && 'tk-toolbar'">
      <div class="gr-filters tk-filters">
        <label class="gr-search">
          <Search :size="16" />
          <input v-model.trim="q" type="search" placeholder="بحث بعنوان المهمة أو المكلّف…">
        </label>
        <div class="ab-viewtog" role="group" aria-label="طريقة العرض">
          <button type="button" :class="['ab-viewtog-btn', view === 'board' && 'is-active']" :aria-pressed="view === 'board'" title="لوحة" @click="view = 'board'"><Columns3 :size="17" /></button>
          <button type="button" :class="['ab-viewtog-btn', view === 'list' && 'is-active']" :aria-pressed="view === 'list'" title="قائمة" @click="view = 'list'"><List :size="17" /></button>
        </div>
        <BaseSelect v-model="fStatus" class="tk-filter" placeholder="الحالة" :options="statusOptions" />
        <BaseSelect v-if="isAdmin" v-model="fCommittee" class="tk-filter" placeholder="لجنة الإشراف" include-placeholder-option :options="committeeOptions" />
        <BaseSelect v-if="!isStaff && !isSupervisor" v-model="fSup" class="tk-filter" placeholder="كل المشرفين" include-placeholder-option :options="supervisorOptions" />
        <BaseSelect v-if="!isStaff" v-model="fGroup" class="tk-filter" placeholder="كل المجموعات" include-placeholder-option value-key="id" label-key="label" :options="groupOptions" />
        <BaseSelect v-if="!isStaff && !isSupervisor" v-model="fDegree" class="tk-filter" placeholder="كل الدرجات" include-placeholder-option :options="degreeOptions" />
        <BaseSelect v-if="!isStaff" v-model="fDept" class="tk-filter" placeholder="كل الأقسام" include-placeholder-option :options="deptOptions" />
        <BaseSelect v-if="!isStaff" v-model="fSpec" class="tk-filter" placeholder="كل التخصصات" include-placeholder-option value-key="id" label-key="name" :options="specOptions" />
        <BaseSelect v-if="isSupervisor" v-model="fGender" class="tk-filter" placeholder="طلاب وطالبات" include-placeholder-option :options="[{ value: 'male', label: 'طلاب' }, { value: 'female', label: 'طالبات' }]" />
        <BaseSelect v-if="view === 'list'" v-model="pageSize" class="tk-filter tk-filter-size" aria-label="عدد الصفوف" :options="pageSizeOptions" />
      </div>
      <div v-if="isSupervisor" class="tk-filters-actions">
        <button type="button" class="pbtn is-green" @click="openComposer"><Plus :size="16" /> مهمة جديدة</button>
      </div>
      </div>

      <SkeletonLoader v-if="!loaded" variant="cards" :rows="6" />

      <SlideTable v-else-if="view === 'list'" :rows="rows" :size="pageSize" label="المهام" :class="loadingTasks && 'tk-busy'">
        <template #default="{ rows: pageRows }">
          <div class="gr-table-wrap">
            <table class="gr-table evp-table tk-table">
              <thead>
                <tr>
                  <th>المهمة</th>
                  <th class="hm-center">{{ isStaff ? 'عضو اللجنة' : 'المجموعة' }}</th>
                  <th v-if="!isStaff" class="hm-center">المكلّفون</th>
                  <th class="hm-center">موعد التسليم</th>
                  <th class="hm-center">الحالة</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="t in pageRows" :key="t.id" class="gr-row" @click="detail = t">
                  <td>
                    <div class="pt-strong">{{ t.title }}</div>
                    <div v-if="t.description" class="pt-muted tk-desc">{{ t.description }}</div>
                    <AttachmentList :files="t.files" compact class="tk-attach" />
                  </td>
                  <td v-if="isStaff" class="hm-center">{{ t.sup }}</td>
                  <td v-else class="hm-center">
                    <div>{{ t.group }}</div>
                    <div class="pt-muted">{{ t.sup }}</div>
                  </td>
                  <td v-if="!isStaff" class="hm-center"><span class="tk-people" :title="names(t)"><span v-for="a in t.assignees.slice(0, 3)" :key="a.id" class="tk-avatar">{{ initials(a.name) }}</span><span v-if="t.assignees.length > 3" class="tk-avatar is-more">+{{ t.assignees.length - 3 }}</span><span v-if="!t.assignees.length" class="pt-muted">كل الفريق</span></span></td>
                  <td class="hm-center tk-nowrap">
                    <div class="mono">{{ t.due ? formatDate(t.due) : '—' }}</div>
                    <div :class="['tk-due', dueTone(t)]">{{ dueLabel(t) }}</div>
                  </td>
                  <td class="hm-center"><span :class="['tk-status', `is-${state(t)}`]">{{ stateLabel(t) }}</span></td>
                </tr>
                <tr v-if="!rows.length"><td :colspan="isStaff ? 4 : 5" class="gr-empty">{{ hasFilters ? 'لا توجد مهام مطابقة للفلاتر' : 'لا توجد مهام بعد — ابدأ بإنشاء مهمة جديدة' }}</td></tr>
              </tbody>
            </table>
          </div>
        </template>
        <template #after>
          <div class="gr-sumbar">
            <span v-for="s in summary" :key="s">{{ s }}</span>
          </div>
        </template>
      </SlideTable>

      <template v-else>
        <div :class="['tk-board', loadingTasks && 'tk-busy']">
          <section v-for="col in columns" :key="col.value" class="tk-col">
            <header class="tk-col-head"><i :class="['tk-dot', `is-${col.value}`]" />{{ col.label }} <span>{{ col.items.length }}</span></header>
            <div class="tk-col-body">
              <article v-for="t in col.items" :key="t.id" class="tk-card" tabindex="0" @click="detail = t" @keydown.enter="detail = t">
                <b>{{ t.title }}</b>
                <span class="pt-muted">{{ isStaff ? t.sup : `${t.group} · ${t.sup}` }}</span>
                <span class="tk-card-who"><Users :size="13" /> {{ names(t) }}</span>
                <footer>
                  <span :class="['tk-due', dueTone(t)]"><CalendarDays :size="13" /> {{ t.due ? dueLabel(t) : 'بلا موعد' }}</span>
                  <span :class="['tk-status', `is-${state(t)}`]">{{ stateLabel(t) }}</span>
                </footer>
                <AttachmentList :files="t.files" compact class="tk-attach" />
                <button v-if="canSeeLog(t)" type="button" class="tk-card-more" :aria-expanded="!!info[t.id]" @click.stop="toggleInfo(t)">
                  <History :size="13" /> سجل الحركة <ChevronDown :size="13" :class="info[t.id] && 'is-open'" />
                </button>
                <div v-if="info[t.id]" class="tk-card-info" @click.stop>
                  <SkeletonLoader v-if="info[t.id] === 'loading'" :rows="3" height="14px" />
                  <template v-else>
                    <p v-if="t.status === 'done'" class="tk-done-by"><Check :size="14" /> أنجزها <b>{{ completedBy(info[t.id].log) || '—' }}</b></p>
                    <h5 class="tk-info-title"><History :size="14" /> السجل <span>{{ info[t.id].log.length }}</span></h5>
                    <ol v-if="info[t.id].log.length" class="tk-card-log">
                      <li v-for="(e, i) in info[t.id].log" :key="i">
                        <b>{{ e.user?.name || 'النظام' }}</b>
                        <span>{{ describeTaskEvent(e) }}</span>
                        <time>{{ shortDate(e.created_at) }}</time>
                      </li>
                    </ol>
                    <p v-else class="tk-info-empty">لا توجد حركات مسجّلة بعد</p>
                  </template>
                </div>
              </article>
              <p v-if="!col.items.length" class="tk-col-empty">لا توجد مهام</p>
            </div>
          </section>
        </div>
        <div class="gr-sumbar">
          <span v-for="s in summary" :key="s">{{ s }}</span>
        </div>
      </template>
    </section>

    <BaseModal v-model="composer" title="مهمة جديدة" size="lg">
      <div class="as-form as-flow">
      <details v-if="!isSupervisor" class="as-acc">
        <summary class="as-acc-head">
          <Paperclip :size="15" />
          <span class="as-acc-t">قالب جاهز <small>اختياري — يعبّئ العنوان والوصف</small></span>
          <ChevronDown :size="17" class="as-acc-chev" />
        </summary>
        <div class="as-acc-body">
          <TemplatePicker kind="task" :title="form.title" :body="form.description" @apply="(t) => useTemplate({ title: t.title || '', description: t.body || '' })" />
        </div>
      </details>

      <section :class="['tk-sec', filled && 'is-filled']">
        <div class="tk-sec-body">
          <label class="pfield">
            <span>عنوان المهمة <b class="as-req">*</b></span>
            <input v-model.trim="form.title" type="text" maxlength="200" placeholder="مثال: تسليم الفصل الثاني من التقرير">
          </label>
          <label class="pfield">
            <span>الوصف والتعليمات</span>
            <textarea v-model.trim="form.description" rows="5" placeholder="ما المطلوب تسليمه، وكيف، ومعايير القبول" />
          </label>
          <div class="pfield">
            <span>موعد التسليم</span>
            <input v-model="form.due" type="date" :min="today">
            <div class="tk-chips">
              <button v-for="c in dueChips" :key="c.days" type="button" :class="['tk-chip', form.due === addDays(c.days) && 'is-on']" @click="form.due = addDays(c.days)">{{ c.label }}</button>
              <button v-if="form.due" type="button" class="tk-chip" @click="form.due = ''">بلا موعد</button>
            </div>
          </div>
          <div class="pfield">
            <span>إرفاق ملفات للمهمة (اختياري)</span>
            <FileDropzone v-model="form.files" multiple />
          </div>
        </div>
      </section>

      <section class="tk-sec">
        <div class="tk-sec-body">
          <nav :class="['tk-aud', isSupervisor ? 'is-2' : !isAdmin && 'is-3']" aria-label="نوع المستلمين">
            <button type="button" :class="audience === 'groups' && 'is-active'" @click="audience = 'groups'">مجموعات محددة</button>
            <button type="button" :class="audience === 'all' && 'is-active'" @click="audience = 'all'">كل المجموعات</button>
            <button v-if="isAdmin" type="button" :class="audience === 'committee' && 'is-active'" @click="setAudience('committee')">لجنة الإشراف</button>
            <button v-if="!isSupervisor" type="button" :class="audience === 'supervisors' && 'is-active'" @click="setAudience('supervisors')">المشرفون</button>
          </nav>
          <GroupPicker v-if="audience === 'groups'" v-model="selected" :groups="groups" />
          <div v-else-if="audience === 'all'" class="palert is-info">ستُنشأ المهمة لكل مجموعات الفصل ({{ groups.length }} مجموعة).</div>
          <div v-else class="tk-people-pick">
            <label class="gr-search">
              <Search :size="16" />
              <input v-model.trim="staffQ" type="search" :placeholder="audience === 'supervisors' ? 'بحث باسم المشرف أو بريده…' : 'بحث باسم العضو أو بريده…'">
            </label>
            <div class="gp-bar">
              <label class="gp-check">
                <input type="checkbox" :checked="allStaffVisible" :indeterminate.prop="!allStaffVisible && staffVisible.some((m) => memberSel.includes(m.id))" @change="toggleStaffVisible">
                تحديد الظاهر ({{ staffVisible.length }})
              </label>
              <span class="pt-muted">المحدّد: <b>{{ memberSel.length }}</b> من {{ staffList.length }}</span>
            </div>
            <ul class="gp-list">
              <li v-for="m in staffVisible" :key="m.id">
                <label :class="['gp-item', memberSel.includes(m.id) && 'is-on']">
                  <input v-model="memberSel" type="checkbox" :value="m.id">
                  <span class="gp-item-main"><b>{{ m.name }}</b><span class="pt-muted mono">{{ m.email }}</span></span>
                </label>
              </li>
              <li v-if="!staffList.length" class="gr-empty">{{ audience === 'supervisors' ? 'لا يوجد مشرفون' : 'لا يوجد أعضاء في لجنة الإشراف' }}</li>
              <li v-else-if="!staffVisible.length" class="gr-empty">لا توجد نتائج مطابقة</li>
            </ul>
          </div>
          <div v-if="audience !== 'all' && targets.length" class="tk-picked">
            <span v-for="t in targets" :key="t.id" class="tk-picked-chip">
              {{ t.name }}
              <button type="button" :aria-label="`إزالة ${t.name}`" @click="unpick(t.id)"><X :size="14" /></button>
            </span>
          </div>
          <div v-if="audience === 'groups' && targets.length" class="pfield">
            <span>المنتسبون للمهمة</span>
            <div class="as-groups">
              <div v-for="g in targets" :key="g.id" class="as-group">
                <b>{{ g.section ? `شعبة ${g.section} — ` : '' }}{{ g.name }}</b>
                <div class="as-assignees">
                  <label v-for="m in g.members" :key="m.id" class="gp-check">
                    <input v-model="form.assignees" type="checkbox" :value="m.id"> {{ m.name }}
                  </label>
                  <span v-if="!g.members.length" class="pt-muted">لا يوجد طلاب</span>
                </div>
              </div>
            </div>
            <small>بدون تحديد في مجموعة = المهمة لكل أعضائها.</small>
          </div>
        </div>
      </section>

      <section v-if="!isSupervisor" class="tk-sec">
        <div class="tk-sec-body">
          <ChannelPicker v-model="form.channels" :restricted="!isStaffAudience" />
        </div>
      </section>
      </div>

      <div v-if="failed.length" class="palert is-warning tk-failed">
        لم تُنشأ المهمة: {{ failed.join('، ') }}
      </div>

      <template #footer>
        <span :class="['as-summary', !canCreate && 'is-missing']">{{ composeHint }}</span>
        <button type="button" class="pbtn is-outline" @click="composer = false">إلغاء</button>
        <button type="button" class="pbtn is-green" :disabled="!canCreate || sending" @click="create">
          <Send :size="16" /> {{ sending ? 'جارٍ الإنشاء…' : `إنشاء المهمة (${targets.length})` }}
        </button>
      </template>
    </BaseModal>

    <TaskDetailModal
      :task="detail" :members="detailMembers" :supervisor="detailSupervisor" :statuses="STATUSES" :show-log="!!detail && canSeeLog(detail)"
      @close="detail = null" @updated="replace" @removed="removeTask" @files="onFiles"
    />
  </div>
</template>

<script>
import { reportFailure, reportRejected } from '@/utils/reportFailure'
import { Check, Paperclip, CalendarDays, ChevronDown, Columns3, History, List, Plus, Search, Send, Users, X } from 'lucide-vue-next'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import ChannelPicker from '@/components/shared/ChannelPicker.vue'
import AttachmentList from '@/components/shared/AttachmentList.vue'
import FileDropzone from '@/components/shared/FileDropzone.vue'
import GroupPicker from '@/components/shared/GroupPicker.vue'
import TemplatePicker from '@/components/shared/TemplatePicker.vue'
import SlideTable from '@/components/ui/SlideTable.vue'
import TaskDetailModal from './TaskDetailModal.vue'
import api from '@/services/api'
import { groupGender } from '@/services/adminData'
import { mapState } from 'pinia'
import { useAuthStore } from '@/stores/auth.store'
import { useTeamsStore } from '@/stores/teams.store'
import { notifyExternal } from '@/services/announcements'
import { toFormData } from '@/services/files'
import { formatDate, initials } from '@/utils/formatters'
import { DEGREES, completedBy, describeTaskEvent } from '@/utils/progressData'

const STATUSES = [
  { value: 'pending', label: 'لم تبدأ' },
  { value: 'in_progress', label: 'قيد التنفيذ' },
  { value: 'review', label: 'قيد المراجعة' },
  { value: 'done', label: 'مكتملة' }
]
const localDay = (d = new Date()) => d.toLocaleDateString('en-CA')
const emptyForm = () => ({ title: '', description: '', due: '', files: [], assignees: [], channels: ['platform'] })

export default {
  name: 'TasksWorkspace',

  components: { AttachmentList, BaseModal, BaseSelect, ChannelPicker, FileDropzone, GroupPicker, SlideTable, TaskDetailModal, TemplatePicker, Check, Paperclip, CalendarDays, ChevronDown, Columns3, History, List, Plus, Search, Send, Users, X },

  props: {
    groups: { type: Array, default: () => [] }
  },

  data() {
    return {
      filled: false,
      STATUSES,
      today: localDay(),
      dueChips: [{ label: 'اليوم', days: 0 }, { label: 'غدًا', days: 1 }, { label: 'بعد أسبوع', days: 7 }, { label: 'بعد أسبوعين', days: 14 }],
      tasks: [],
      loadingTasks: false,
      loaded: false,
      counts: {},
      reqId: 0,
      view: 'board',
      pageSize: 25,
      pageSizeOptions: [
        { value: 25, label: 'عرض 25' },
        { value: 50, label: 'عرض 50' },
        { value: 100, label: 'عرض 100' }
      ],
      q: '',
      fCommittee: '',
      fGroup: '',
      fSup: '',
      info: {},
      fDegree: '',
      fDept: '',
      fSpec: '',
      fGender: '',
      DEGREES,
      fStatus: '',
      committee: [],
      supervisors: [],
      detail: null,
      composer: false,
      step: 0,
      audience: 'groups',
      selected: [],
      memberSel: [],
      staffQ: '',
      form: emptyForm(),
      sending: false,
      failed: []
    }
  },

  computed: {
    ...mapState(useAuthStore, ['userRole', 'user']),
    ...mapState(useTeamsStore, ['specializationFilterOptions', 'departments', 'specializations']),
    deptOptions() {
      return [...this.departments]
        .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'))
        .map((d) => ({ value: d.id, label: d.name }))
    },
    isSupervisor() {
      return this.userRole === 'supervisor'
    },
    isAdmin() {
      return this.userRole === 'super_admin'
    },
    off() {
      return this.isSupervisor ? 0 : 1
    },
    steps() {
      return [...(this.off ? ['القوالب'] : []), 'تفاصيل المهمة', 'المستلمون', 'المراجعة والإرسال']
    },
    isStaff() {
      return this.fCommittee !== ''
    },
    staffList() {
      return this.audience === 'supervisors' ? this.supervisors : this.committee
    },
    staffVisible() {
      const q = this.staffQ.toLowerCase()
      return q ? this.staffList.filter((m) => `${m.name} ${m.email}`.toLowerCase().includes(q)) : this.staffList
    },
    allStaffVisible() {
      return this.staffVisible.length > 0 && this.staffVisible.every((m) => this.memberSel.includes(m.id))
    },
    groupById() {
      return Object.fromEntries(this.groups.map((g) => [g.id, g]))
    },
    groupOptions() {
      return this.groupPool('group').map((g) => ({ id: g.id, label: g.section ? `شعبة ${g.section} — ${g.name}` : g.name }))
    },
    stats() {
      return [
        { value: '', label: 'كل المهام', count: this.counts.all ?? 0 },
        ...STATUSES.map((s) => ({ ...s, count: this.counts[s.value] ?? 0 })),
        { value: 'late', label: 'متأخرة', count: this.counts.late ?? 0 }
      ]
    },
    hasFilters() {
      return !!(this.q || this.fCommittee || this.fGroup || this.fSup || this.fStatus || this.fDegree || this.fDept || this.fSpec || this.fGender)
    },
    params() {
      const person = this.fCommittee
      const p = { audience: this.isStaff ? 'committee' : 'groups', assignee_id: person, team_id: this.fGroup, supervisor_id: this.fSup, degree: this.fDegree, department_id: this.fDept, specialization_id: this.fSpec, status: this.fStatus, q: this.q }
      return Object.fromEntries(Object.entries(p).filter(([, v]) => v !== ''))
    },
    summary() {
      const all = this.counts.all ?? 0
      return [
        `عدد المهام: ${this.rows.length}`,
        `المكتملة: ${this.counts.done ?? 0}`,
        `المتأخرة: ${this.counts.late ?? 0}`,
        `نسبة الإنجاز: ${all ? Math.round(((this.counts.done ?? 0) / all) * 100) : 0}%`
      ]
    },
    rows() {
      return this.tasks
    },
    columns() {
      return STATUSES.map((s) => ({ ...s, items: this.rows.filter((t) => t.status === s.value) }))
    },
    detailMembers() {
      if (!this.detail) return []
      if (this.detail.groupId) return this.groupById[this.detail.groupId]?.members || []
      const ids = this.detail.assignees.map((a) => a.id)
      return this.supervisors.some((s) => ids.includes(s.id)) ? this.supervisors : this.committee
    },
    detailSupervisor() {
      return this.detail?.groupId ? (this.groupById[this.detail.groupId]?.sup || null) : null
    },
    isStaffAudience() {
      return this.audience === 'committee' || this.audience === 'supervisors'
    },
    targets() {
      if (this.isStaffAudience) return this.staffList.filter((m) => this.memberSel.includes(m.id))
      return this.audience === 'all' ? this.groups : this.groups.filter((g) => this.selected.includes(g.id))
    },
    pickedAssignees() {
      const ids = new Set(this.targets.flatMap((g) => g.members.map((m) => m.id)))
      return this.form.assignees.filter((id) => ids.has(id))
    },
    specOptions() {
      return [...this.specializations]
        .filter((s) => !this.fDept || s.department_id === this.fDept)
        .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'))
        .map((s) => ({ id: s.id, value: s.id, name: s.name, label: s.name }))
    },
    deptIdOfSpec() {
      const m = {}
      this.specializations.forEach((s) => { m[s.id] = s.department_id })
      return m
    },
    statusOptions() {
      return this.stats.map((s) => ({ value: s.value, label: `${s.label} (${s.count})` }))
    },
    committeeOptions() {
      return this.committee.map((m) => ({ value: m.id, label: m.name }))
    },
    supervisorOptions() {
      if (!(this.fDegree || this.fSpec || this.fGender)) return this.supervisors.map((s) => ({ value: s.id, label: s.name }))
      const ids = new Set(this.groupPool('sup').map((g) => g.sup?.id).filter(Boolean))
      return this.supervisors.filter((s) => ids.has(s.id)).map((s) => ({ value: s.id, label: s.name }))
    },
    degreeOptions() {
      const present = new Set(this.groupPool('degree').map((g) => g.degree).filter(Boolean))
      const entries = Object.entries(this.DEGREES)
      return (present.size ? entries.filter(([v]) => present.has(v)) : entries).map(([value, label]) => ({ value, label }))
    },
    canCreate() {
      return !!this.form.title && this.targets.length > 0
    },
    targetNoun() {
      return { committee: 'عضو لجنة', supervisors: 'مشرف' }[this.audience] || 'مجموعة'
    },
    composeHint() {
      if (!this.form.title) return 'أدخل عنوان المهمة'
      if (!this.targets.length) return `اختر ${this.targetNoun} واحدًا على الأقل`.replace('مجموعة واحدًا', 'مجموعة واحدة')
      return `ستُنشأ لـ ${this.targets.length} ${this.targetNoun}`
    }
  },

  watch: {
    groups() {
      if (this.isSupervisor) this.load()
    },
    q() {
      clearTimeout(this.qTimer)
      this.qTimer = setTimeout(this.load, 350)
    },
    fCommittee(v) {
      if (v) Object.assign(this, { fGroup: '', fSup: '', fDegree: '', fDept: '', fSpec: '' })
      this.load()
    },
    fGroup: 'load',
    fSup: 'cascade',
    fDegree: 'cascade',
    fDept: 'cascade',
    fSpec: 'cascade',
    fGender: 'cascade',
    fStatus: 'load'
  },

  async created() {
    this.load()
    useTeamsStore().fetchOrgCatalog().catch(reportFailure('تعذّر تحميل الأقسام والتخصصات'))
    const people = (role) => api.get('/users', { params: { role } })
      .then(({ data }) => (data.data || data).map((u) => ({ id: u.id, name: u.name, email: u.email || '', whatsapp: u.whatsapp || '' })))
      .catch(reportFailure('تعذّر تحميل قائمة المستلمين', []))
    if (!this.isSupervisor) [this.committee, this.supervisors] = await Promise.all([people('committee'), people('supervisor')])
  },

  beforeUnmount() {
    clearTimeout(this.qTimer)
  },

  methods: {
    useTemplate(fields) {
      Object.assign(this.form, fields)
      this.step = this.off
      this.filled = false
      requestAnimationFrame(() => { this.filled = true })
      clearTimeout(this.filledTimer)
      this.filledTimer = setTimeout(() => { this.filled = false }, 1600)
    },

    canSeeLog(t) {
      if (this.isAdmin) return true
      if (this.isSupervisor) return !!t.groupId
      const committeeIds = new Set(this.committee.map((u) => u.id))
      return !!t.groupId || !(t.assignees || []).some((a) => committeeIds.has(a.id))
    },

    shortDate(v) {
      const d = new Date(v)
      if (Number.isNaN(d.getTime())) return '—'
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d)
    },

    formatDate,
    initials,
    completedBy,
    describeTaskEvent,

    async toggleInfo(t) {
      if (this.info[t.id]) {
        this.info = { ...this.info, [t.id]: undefined }
        return
      }
      this.info = { ...this.info, [t.id]: 'loading' }
      const log = await api.get(`/tasks/${t.id}/activity`).catch(reportFailure('تعذّر تحميل سجل المهمة', null))
      if (this.info[t.id]) this.info = { ...this.info, [t.id]: { log: log?.data || [] } }
    },

    onFiles({ id, files }) {
      this.tasks = this.tasks.map((t) => (t.id === id ? { ...t, files: [...files] } : t))
    },

    addDays(n) {
      const d = new Date()
      d.setDate(d.getDate() + n)
      return localDay(d)
    },

    normalize(t) {
      const team = t.team || {}
      const g = this.groupById[t.team_id]
      const section = team.section ?? g?.section
      return {
        id: t.id,
        title: t.title,
        description: t.description || '',
        status: t.status,
        due: t.due_date || '',
        assignees: t.assignees || [],
        files: t.files || [],
        createdBy: t.created_by?.id ?? null,
        created_by: t.created_by || null,
        groupId: t.team_id,
        group: !t.team_id ? (this.isStaff ? 'لجنة الإشراف' : 'مهمة للمشرف') : section ? `شعبة ${section}` : team.name || g?.name || '—',
        sup: !t.team_id ? (t.assignees || []).map((a) => a.name).join('، ') || '—' : team.supervisor?.name || g?.sup.name || '—'
      }
    },

    groupPool(exclude) {
      return this.groups.filter((g) =>
        (exclude === 'sup' || !this.fSup || g.sup?.id === this.fSup) &&
        (exclude === 'degree' || !this.fDegree || g.degree === this.fDegree) &&
        (exclude === 'spec' || !this.fSpec || g.specId === this.fSpec) &&
        (exclude === 'gender' || !this.fGender || groupGender(g) === this.fGender))
    },

    pruneFilters() {
      if (!this.groups.length) return
      if (this.fGroup && !this.groupOptions.some((o) => o.id === this.fGroup)) this.fGroup = ''
      if (this.fSpec && !this.specOptions.some((o) => o.id === this.fSpec)) this.fSpec = ''
      if (this.fDegree && !this.degreeOptions.some((o) => o.value === this.fDegree)) this.fDegree = ''
    },

    cascade() {
      this.pruneFilters()
      this.load()
    },

    async load() {
      if (this.isSupervisor) return this.loadOwnGroups()
      const id = ++this.reqId
      this.loadingTasks = true
      try {
        const { data } = await api.get('/tasks', { params: this.params })
        if (id !== this.reqId) return
        this.tasks = (data.data || []).map(this.normalize)
        this.counts = data.meta?.counts || {}
      } catch (err) {
        if (id === this.reqId) this.$toast?.error(err.normalized?.message || 'تعذّر تحميل المهام')
      } finally {
        if (id === this.reqId) {
          this.loadingTasks = false
          this.loaded = true
        }
      }
    },

    async loadOwnGroups() {
      const id = ++this.reqId
      this.loadingTasks = true
      const lists = reportRejected('تعذّر تحميل مهام بعض المجموعات', await Promise.allSettled(this.groups.map((g) => api.get(`/teams/${g.id}/tasks`))))
      if (id !== this.reqId) return
      const all = lists.flatMap((r, i) => (r.value?.data?.data || r.value?.data || []).map((t) => ({ ...t, team_id: t.team_id ?? this.groups[i].id })))
      const g = (t) => this.groupById[t.team_id] || {}
      const q = this.q
      const base = all.filter((t) => (!this.fGroup || t.team_id === this.fGroup) && (!this.fDegree || g(t).degree === this.fDegree) &&
        (!this.fDept || this.deptIdOfSpec[g(t).specId] === this.fDept) &&
        (!this.fSpec || g(t).specId === this.fSpec) && (!this.fGender || groupGender(g(t)) === this.fGender) && (!q || `${t.title} ${(t.assignees || []).map((a) => a.name).join(' ')}`.includes(q)))
      const late = (t) => t.status !== 'done' && t.due_date && t.due_date < this.today
      this.counts = { all: base.length, late: base.filter(late).length }
      STATUSES.forEach((st) => { this.counts[st.value] = base.filter((t) => t.status === st.value).length })
      this.tasks = base
        .filter((t) => !this.fStatus || (this.fStatus === 'late' ? late(t) : t.status === this.fStatus))
        .sort((a, b) => (late(b) - late(a)) || String(a.due_date || '9').localeCompare(String(b.due_date || '9')))
        .map(this.normalize)
      this.loadingTasks = false
      this.loaded = true
    },

    state(t) {
      return t.status !== 'done' && t.due && t.due < this.today ? 'late' : t.status
    },

    dueDays(t) {
      return Math.round((Date.parse(t.due) - Date.parse(this.today)) / 864e5)
    },

    dueLabel(t) {
      if (!t.due) return 'بلا موعد'
      if (t.status === 'done') return 'مكتملة'
      const d = this.dueDays(t)
      if (d < 0) return `متأخرة ${-d} يوم`
      return d === 0 ? 'اليوم' : d === 1 ? 'غدًا' : `بعد ${d} أيام`
    },

    dueTone(t) {
      if (!t.due || t.status === 'done') return ''
      const d = this.dueDays(t)
      return d < 0 ? 'is-late' : d <= 2 ? 'is-soon' : ''
    },

    names(t) {
      return t.assignees.map((a) => a.name).join('، ') || 'كل أعضاء المجموعة'
    },

    stateLabel(t) {
      return this.state(t) === 'late' ? 'متأخرة' : STATUSES.find((s) => s.value === t.status)?.label || t.status
    },

    replace(raw) {
      if (this.detail?.id === raw.id) this.detail = this.normalize(raw)
      this.load()
    },

    removeTask() {
      this.detail = null
      this.load()
    },

    clearFilters() {
      Object.assign(this, { q: '', fCommittee: '', fGroup: '', fSup: '', fStatus: '', fDegree: '', fDept: '', fSpec: '', fGender: '' })
    },

    openComposer() {
      this.form = emptyForm()
      this.failed = []
      this.step = 0
      this.selected = this.fGroup ? [this.fGroup] : []
      const person = this.fCommittee
      this.audience = this.isStaff ? 'committee' : 'groups'
      this.memberSel = person ? [person] : []
      this.composer = true
    },

    toggleStaffVisible() {
      const ids = this.staffVisible.map((m) => m.id)
      this.memberSel = this.allStaffVisible
        ? this.memberSel.filter((id) => !ids.includes(id))
        : [...new Set([...this.memberSel, ...ids])]
    },

    unpick(id) {
      if (this.isStaffAudience) this.memberSel = this.memberSel.filter((x) => x !== id)
      else this.selected = this.selected.filter((x) => x !== id)
    },

    setAudience(a) {
      if (this.audience !== a) Object.assign(this, { memberSel: [], staffQ: '' })
      this.audience = a
    },

    async create() {
      const f = this.form
      const targets = this.targets
      const noun = this.targetNoun
      this.sending = true
      this.failed = []
      const payload = { title: f.title, description: f.description, due_date: f.due }
      let created = 0
      try {
        if (this.isStaffAudience) {
          const { data } = await api.post('/staff/tasks', toFormData({ ...payload, user_ids: targets.map((m) => m.id) }, f.files), { timeout: 120000 })
          created = data.data.length
          if (f.channels.length > 1) {
            const text = [`مهمة جديدة من الإدارة العامة: ${f.title}`, f.due && `موعد التسليم: ${f.due}`, f.description, 'التفاصيل والمرفقات على منصة مسار'].filter(Boolean).join('\n\n')
            const warnings = await notifyExternal(targets, f.channels, `مهمة جديدة: ${f.title}`, text)
            if (warnings.length) this.$toast?.warning(warnings.join(' · '))
          }
        } else {
          const assignee_ids = this.audience === 'groups' ? this.pickedAssignees : []
          const { data } = await api.post('/tasks/batch', toFormData({ ...payload, team_ids: targets.map((g) => g.id), assignee_ids }, f.files), { timeout: 120000 })
          created = data.data.length
        }
      } catch (err) {
        this.failed = [err.normalized?.message]
      }
      this.sending = false
      if (created) {
        this.$toast?.success(`أُنشئت المهمة لـ ${created} ${noun}`)
        this.load()
      }
      if (!this.failed.length) this.composer = false
    }
  }
}
</script>
