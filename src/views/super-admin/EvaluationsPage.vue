<template>
  <div class="dash evp-page">
    <section v-if="isStaff" id="ev-forms" class="dash-card">
      <div class="dash-card-head dp-set-head">
        <button type="button" class="dp-set-toggle" :aria-expanded="formsOpen" @click="formsOpen = !formsOpen">
          <span class="dp-set-titles">
            <h3>إعداد نماذج التقييم</h3>
            <small class="dp-set-count">بنود النموذج وطريقة التقييم وأوزان الأقسام</small>
          </span>
          <ChevronDown :size="18" :class="['dp-set-caret', formsOpen && 'is-open']" />
        </button>
      </div>
      <div v-show="formsOpen" class="dp-set-body">
        <EvaluationFormEditor />
      </div>
    </section>

    <nav v-if="!isStaff" class="evp-modes" aria-label="نوع التقييم">
      <button v-for="m in modes" :key="m.key" type="button" :class="mode === m.key && 'is-active'" :aria-pressed="mode === m.key" @click="mode = m.key">
        <b>{{ m.label }}</b><small>{{ m.hint }}</small><span v-if="m.left">بانتظارك {{ m.left }}</span>
      </button>
    </nav>

    <div class="dp-kpis evp-kpis">
      <div class="dp-kpi"><b>{{ groupsWithStatus.length }}</b><span>{{ isStaff ? 'المجموعات' : mode === 'own' ? 'مجموعاتي' : 'مجموعات أناقشها' }}</span></div>
      <div class="dp-kpi is-good"><b>{{ statusCount('done') }}</b><span>مكتمل التقييم</span></div>
      <div class="dp-kpi is-warn"><b>{{ statusCount('partial') }}</b><span>قيد التقييم</span></div>
      <div class="dp-kpi"><b>{{ avg }}</b><span>متوسط الدرجات</span></div>
    </div>

    <section class="gr gr-card evp-card">
      <div class="gr-card-title">
        <h3>{{ isStaff ? 'تقييم المجموعات' : mode === 'own' ? 'تقييم مجموعاتي' : 'تقييم المجموعات التي أناقشها' }}</h3>
        <span class="dash-chip">{{ groupTable.length }} من {{ groupsWithStatus.length }} مجموعة</span>
      </div>

      <div class="gr-filters" aria-label="تصفية المجموعات">
        <label class="gr-search">
          <Search :size="16" />
          <input v-model.trim="gq" type="search" placeholder="بحث برقم الشعبة أو المشروع أو الطالب…">
        </label>
        <label class="gr-pick">
          <select v-model="gStatus" class="gr-select" aria-label="الحالة">
            <option value="">كل الحالات ({{ groupsWithStatus.length }})</option>
            <option v-for="(l, k) in STATUS" :key="k" :value="k">{{ l.label }} ({{ statusCount(k) }})</option>
          </select>
        </label>
        <label class="gr-pick">
          <select v-model="gDept" class="gr-select" aria-label="القسم">
            <option value="">كل الأقسام</option>
            <option v-for="d in departmentFilterOptions" :key="d.value" :value="d.value">{{ d.label }}</option>
          </select>
        </label>
        <label class="gr-pick">
          <select v-model="gSpec" class="gr-select" aria-label="التخصص">
            <option value="">كل التخصصات</option>
            <option v-for="s in gSpecOptions" :key="s.value" :value="s.value">{{ s.label }}</option>
          </select>
        </label>
        <label v-if="isStaff" class="gr-pick">
          <select v-model="gSup" class="gr-select" aria-label="المشرف">
            <option value="">كل المشرفين</option>
            <option v-for="s in supSelectOptions" :key="s.value" :value="s.value">{{ s.label }}</option>
          </select>
        </label>
        <label class="gr-pick gr-pick-rows">
          <select v-model.number="gSize" class="gr-select" aria-label="عدد الصفوف">
            <option :value="25">عرض 25</option>
            <option :value="50">عرض 50</option>
            <option :value="100">عرض 100</option>
          </select>
        </label>
      </div>

      <SlideTable :rows="groupTable" :size="gSize" label="المجموعات">
        <template #default="{ rows: shown }">
          <div class="gr-table-wrap">
            <table class="gr-table evp-table">
              <thead>
                <tr>
                  <th class="hm-center">الشعبة</th>
                  <th>المشروع والطلبة</th>
                  <th v-if="isStaff">المشرف</th>
                  <th>الدرجة</th>
                  <th v-if="isStaff" class="hm-center">المشرف</th>
                  <th v-if="isStaff" class="hm-center">اللجنة</th>
                  <th class="hm-center">الحالة</th>
                  <th aria-label="إجراء" />
                </tr>
              </thead>
              <tbody>
                <tr v-for="g in shown" :key="g.id" class="gr-row" @click="openSheet(g.id)">
                  <td class="hm-center"><span class="ev-sec-chip">{{ g.section }}</span></td>
                  <td>
                    <span class="gr-name">{{ g.projectName }}</span>
                    <span class="evp-mems">
                      <span v-for="name in g.members" :key="name" class="evp-mem">{{ name }}</span>
                    </span>
                  </td>
                  <td v-if="isStaff" class="pt-strong"><button v-if="g.supId" type="button" class="ev-suplink" title="عرض بروفايل المشرف ومجموعاته" @click.stop="openPerson('supervisor', g.supId, g.sup)">{{ g.sup }}</button><span v-else>{{ g.sup }}</span></td>
                  <td>{{ g.degree }}</td>
                  <td v-if="isStaff" class="hm-center"><span :class="['rv-pill', g.supMark ? 'is-approved' : '']">{{ g.supMark ? 'تم' : 'لم يتم' }}</span></td>
                  <td v-if="isStaff" class="hm-center"><span :class="['rv-pill', g.comMark ? 'is-approved' : '']">{{ g.comMark ? 'تم' : 'لم يتم' }}</span></td>
                  <td class="hm-center"><span :class="['rv-pill', STATUS_PILL[g.status]]">{{ STATUS[g.status].label }}</span></td>
                  <td @click.stop>
                    <button type="button" class="pbtn is-cyan is-sm" @click="openSheet(g.id)">
                      <ClipboardPen :size="15" /> {{ g.status === 'none' && !isStaff ? 'ابدأ التقييم' : g.status === 'partial' && !isStaff ? 'أكمل التقييم' : 'فتح التقييم' }}
                    </button>
                  </td>
                </tr>
                <SkeletonLoader v-if="loading && !groupTable.length" variant="table" :cols="isStaff ? 8 : 5" :rows="5" />
                <tr v-else-if="!groupTable.length"><td :colspan="isStaff ? 8 : 5" class="gr-empty">{{ emptyText }}</td></tr>
              </tbody>
            </table>
          </div>
        </template>
        <template #after>
          <div class="gr-sumbar">
            <span>عدد المجموعات: {{ groupTable.length }}</span>
            <span v-for="(l, k) in STATUS" :key="k">{{ l.label }}: {{ groupTable.filter((g) => g.status === k).length }}</span>
            <span>الطلبة: {{ groupTable.reduce((n, g) => n + g.members.length, 0) }}</span>
          </div>
        </template>
      </SlideTable>
    </section>

    <section v-if="isStaff || mode === 'own'" class="gr gr-card evp-card">
      <div class="gr-card-title">
        <h3>نتائج المجموعات</h3>
        <span class="dash-chip">{{ resultTable.length }} طالبًا</span>
      </div>

      <div class="gr-filters" aria-label="تصفية النتائج">
        <label class="gr-search">
          <Search :size="16" />
          <input v-model.trim="rq" type="search" placeholder="بحث بالطالب أو الرقم الجامعي أو الشعبة…">
        </label>
        <label v-if="isStaff" class="gr-pick">
          <select v-model="f.dept" class="gr-select" aria-label="القسم">
            <option value="">كل الأقسام</option>
            <option v-for="d in departmentFilterOptions" :key="d.value" :value="d.value">{{ d.label }}</option>
          </select>
        </label>
        <label v-if="isStaff" class="gr-pick">
          <select v-model="f.spec" class="gr-select" aria-label="التخصص">
            <option value="">كل التخصصات</option>
            <option v-for="s in rSpecOptions" :key="s.value" :value="s.value">{{ s.label }}</option>
          </select>
        </label>
        <label v-if="isStaff" class="gr-pick">
          <select v-model="f.degree" class="gr-select" aria-label="الدرجة">
            <option value="">دبلوم وبكالوريوس</option>
            <option v-for="d in degreeSelectOptions" :key="d.value" :value="d.value">{{ d.label }}</option>
          </select>
        </label>
        <label v-if="isStaff" class="gr-pick">
          <select v-model="f.gender" class="gr-select" aria-label="الفئة">
            <option value="">طلاب وطالبات</option>
            <option v-for="g in genderSelectOptions" :key="g.value" :value="g.value">{{ g.label }}</option>
          </select>
        </label>
        <label v-if="isStaff" class="gr-pick">
          <select v-model="f.region" class="gr-select" aria-label="المنطقة">
            <option value="">كل المناطق</option>
            <option v-for="r in regionSelectOptions" :key="r.value" :value="r.value">{{ r.label }}</option>
          </select>
        </label>
        <label v-if="isStaff" class="gr-pick">
          <select v-model="f.featured" class="gr-select" aria-label="المرموق">
            <option value="">الكل</option>
            <option value="yes">مشروع مرموق</option>
            <option value="no">غير مرموق</option>
          </select>
        </label>
        <label class="gr-pick">
          <select v-model="f.grade" class="gr-select" aria-label="التقدير">
            <option value="">كل التقديرات</option>
            <option v-for="g in GRADE_NAMES" :key="g" :value="g">{{ g }}</option>
          </select>
        </label>
        <label class="gr-pick gr-pick-rows">
          <select v-model.number="rSize" class="gr-select" aria-label="عدد الصفوف">
            <option :value="25">عرض 25</option>
            <option :value="50">عرض 50</option>
            <option :value="100">عرض 100</option>
          </select>
        </label>
      </div>

      <SlideTable :rows="resultTable" :size="rSize" label="النتائج">
        <template #default="{ rows: shown }">
          <div class="gr-table-wrap">
            <table class="gr-table evp-table">
              <thead>
                <tr>
                  <th class="hm-center">الترتيب</th>
                  <th>الطالب</th>
                  <th>المشروع</th>
                  <th>الدرجة</th>
                  <th class="hm-center">المشرف</th>
                  <th class="hm-center">اللجنة</th>
                  <th class="hm-center">المجموع</th>
                  <th class="hm-center">التقدير</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in shown" :key="r.id" class="gr-row" @click="openSheet(r.teamId)">
                  <td class="hm-center"><b class="evp-rank">{{ r.rank }}</b></td>
                  <td>
                    <span class="gr-name">{{ r.name }}</span>
                    <span class="evp-sub"><span class="mono">{{ r.number }}</span> · {{ r.gender }} · {{ r.section }}</span>
                  </td>
                  <td>
                    <span class="gr-name">{{ r.projectName }}<Crown v-if="r.featured" :size="12" fill="currentColor" class="ev-star" /></span>
                    <span v-if="r.featured" class="evp-sub">مرموق: {{ r.featuredBy ? `اختاره ${r.featuredBy}` : 'لم يُسجَّل من اختاره' }}</span>
                    <span class="evp-sub"><button v-if="r.supId" type="button" class="ev-suplink" title="عرض بروفايل المشرف ومجموعاته" @click.stop="openPerson('supervisor', r.supId, r.supName)">{{ r.supName }}</button><template v-else>{{ r.supName }}</template></span>
                  </td>
                  <td>{{ r.degree }}</td>
                  <td class="hm-center"><span class="mono">{{ r.supScore ?? '—' }}</span></td>
                  <td class="hm-center"><span class="mono">{{ r.comScore ?? '—' }}</span></td>
                  <td class="hm-center">
                    <span class="evp-score">
                      <span class="evp-score-bar"><span :style="{ width: Math.min(100, Number(r.score) || 0) + '%' }" /></span>
                      <b class="mono">{{ r.score ?? '—' }}</b>
                    </span>
                  </td>
                  <td class="hm-center"><span :class="['rv-pill', VARIANT_PILL[r.variant]]">{{ r.gradeLabel }}</span></td>
                </tr>
                <SkeletonLoader v-if="loading && !resultTable.length" variant="table" :cols="8" :rows="5" />
                <tr v-else-if="!resultTable.length"><td colspan="8" class="gr-empty">لا توجد نتائج مطابقة</td></tr>
              </tbody>
            </table>
          </div>
        </template>
        <template #after>
          <div class="gr-sumbar">
            <span>عدد الطلبة: {{ resultTable.length }}</span>
            <span>متوسط الدرجات: {{ avg }}</span>
            <span v-for="g in GRADE_NAMES" :key="g">{{ g }}: {{ resultTable.filter((r) => r.gradeLabel === g).length }}</span>
          </div>
        </template>
      </SlideTable>
    </section>

    <ProfileModal v-model="profile.open" :kind="profile.kind" :person-id="profile.id" :name="profile.name" />
  </div>
</template>

<script>
import { reportFailure, reportRejected } from '@/utils/reportFailure'
import { mapState } from 'pinia'
import { ClipboardPen, Search, Crown, ChevronDown } from 'lucide-vue-next'
import SlideTable from '@/components/ui/SlideTable.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import EvaluationFormEditor from './EvaluationFormEditor.vue'
import ProfileModal from '@/components/shared/ProfileModal.vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { useTeamsStore } from '@/stores/teams.store'
import { DEGREES, GENDERS, REGIONS, fetchGroups } from '@/utils/progressData'
import { grade } from '@/utils/evaluation'

const STATUS = {
  done: { label: 'مكتمل', variant: 'success' },
  partial: { label: 'قيد التقييم', variant: 'info' },
  none: { label: 'لم يُقيَّم', variant: 'neutral' }
}
const STATUS_PILL = { done: 'is-approved', partial: 'is-pending', none: '' }

const EMPTY_FILTERS = { degree: '', gender: '', grade: '', featured: '', region: '', dept: '', spec: '' }

const GRADE_VARIANTS = {
  ممتاز: 'success',
  'جيد جدًا': 'success',
  جيد: 'success',
  مقبول: 'warning',
  راسب: 'error',
  'غير مكتمل': 'neutral'
}
const VARIANT_PILL = { success: 'is-approved', info: 'is-pending', warning: 'is-pending', error: 'is-rejected', neutral: '' }

export default {
  name: 'EvaluationsPage',

  components: { SlideTable, SkeletonLoader, EvaluationFormEditor, ProfileModal, Search, ClipboardPen, Crown, ChevronDown },

  data() {
    return {
      DEGREES, REGIONS, STATUS, STATUS_PILL, VARIANT_PILL, GRADE_NAMES: Object.keys(GRADE_VARIANTS),
      ClipboardPen,
      mode: 'own',
      formsOpen: (() => { try { return localStorage.getItem('ev-forms-open') === '1' } catch { return false } })(),
      groups: [],
      examining: [],
      results: [],
      loading: true,
      gq: '', rq: '', gSup: '', gStatus: '', gDept: '', gSpec: '',
      gSize: 25, rSize: 25,
      f: { ...EMPTY_FILTERS },
      profile: { open: false, kind: 'supervisor', id: null, name: '' }
    }
  },

  watch: {
    formsOpen(open) {
      try { localStorage.setItem('ev-forms-open', open ? '1' : '0') } catch { return }
    },
    gDept() {
      if (this.gSpec && !this.gSpecOptions.some((o) => o.value === this.gSpec)) this.gSpec = ''
    },
    'f.dept'() {
      if (this.f.spec && !this.rSpecOptions.some((o) => o.value === this.f.spec)) this.f.spec = ''
    }
  },

  computed: {
    ...mapState(useAuthStore, ['userRole', 'user']),
    ...mapState(useTeamsStore, ['departmentFilterOptions']),
    isStaff() {
      return this.userRole === 'super_admin' || this.userRole === 'committee'
    },
    gSpecOptions() {
      return useTeamsStore().specializationFilterOptionsForDept(this.gDept)
    },
    rSpecOptions() {
      return useTeamsStore().specializationFilterOptionsForDept(this.f.dept)
    },
    groupInfoById() {
      const m = {}
      this.groups.forEach((g) => { m[g.id] = { dept: g.dept, spec: g.spec } })
      return m
    },
    supSelectOptions() {
      const map = new Map()
      this.groups.forEach((g) => g.sup?.id && map.set(g.sup.id, g.sup))
      return [...map.values()].map((s) => ({ value: s.id, label: s.name }))
    },
    degreeSelectOptions() {
      return Object.entries(DEGREES).map(([value, label]) => ({ value, label }))
    },
    genderSelectOptions() {
      return Object.entries(GENDERS).map(([value, label]) => ({ value, label }))
    },
    regionSelectOptions() {
      return Object.entries(REGIONS).map(([value, label]) => ({ value, label }))
    },
    ownGroups() {
      return this.groups.filter((g) => g.sup.id === this.user?.id).map((g) => {
        const marked = g.members.filter((m) => this.results.some((r) => r.team?.id === g.id && r.student?.id === m.id && r.supervisor_score != null)).length
        return { ...g, ev: { status: !marked ? 'none' : marked < g.members.length ? 'partial' : 'done' } }
      })
    },
    examinedGroups() {
      return this.examining.map((t) => ({ ...t, sup: t.supervisor || { id: null, name: '—' }, ev: { status: t.status } }))
    },
    modes() {
      const left = (list) => list.filter((g) => g.ev.status !== 'done').length
      return [
        { key: 'own', label: 'مجموعاتي', hint: 'نموذج المشرف للمجموعات التي أشرف عليها', left: left(this.ownGroups) },
        { key: 'examining', label: 'مجموعات أناقشها', hint: 'نموذج المناقش، ولا يراه باقي المناقشين', left: left(this.examinedGroups) }
      ]
    },
    emptyText() {
      if (this.groupsWithStatus.length) return 'لا توجد مجموعات مطابقة للفلاتر'
      if (this.isStaff) return 'لا توجد مجموعات في هذا الفصل'
      return this.mode === 'own' ? 'لا توجد مجموعات تشرف عليها في هذا الفصل' : 'لم تُنشر بعد مناقشات أنت مناقش فيها'
    },
    groupsWithStatus() {
      if (!this.isStaff) return this.mode === 'own' ? this.ownGroups : this.examinedGroups
      const byTeam = {}
      this.results.forEach((r) => (byTeam[r.team?.id] ||= []).push(r))
      return this.groups.map((g) => {
        const rs = byTeam[g.id] || []
        const all = (key) => g.members.length > 0 && g.members.every((m) => rs.some((r) => r.student?.id === m.id && r[key] != null))
        const sup = all('supervisor_score')
        const com = all('committee_score')
        const any = rs.some((r) => r.supervisor_score != null || r.committee_score != null)
        return { ...g, ev: { sup, com, status: sup && com ? 'done' : any ? 'partial' : 'none' } }
      })
    },
    groupTable() {
      const q = this.gq
      return this.groupsWithStatus
        .filter((g) =>
          (!q || `${g.section} ${g.name} ${g.project?.name || ''} ${g.members.map((m) => m.name).join(' ')}`.includes(q)) &&
          (!this.gDept || g.dept === this.gDept) && (!this.gSpec || g.spec === this.gSpec) &&
          (!this.gSup || g.sup.id === this.gSup) && (!this.gStatus || g.ev.status === this.gStatus)
        )
        .map((g) => ({
          id: g.id,
          section: g.section ? `شعبة ${g.section}` : g.name,
          projectName: g.project?.name || 'لم يُسجَّل مشروع',
          members: g.members.map((m) => m.name),
          sup: g.sup.name,
          supId: g.sup?.id ?? null,
          degree: DEGREES[g.degree] || '—',
          supMark: g.ev.sup,
          comMark: g.ev.com,
          status: g.ev.status
        }))
    },
    rank() {
      const out = {}
      let place = 0
      this.results.forEach((r, i) => { if (!i || r.score !== this.results[i - 1].score) place++; out[r.id] = place })
      return out
    },
    resultTable() {
      const { degree, gender, featured, region } = this.f
      const q = this.rq
      return this.results
        .filter((r) => {
          const info = this.groupInfoById[r.team?.id] || {}
          return (!q || `${r.student?.name} ${r.student?.university_number} ${r.team?.section} ${r.team?.name} ${r.project?.name}`.includes(q)) &&
          (!this.f.dept || info.dept === this.f.dept) && (!this.f.spec || info.spec === this.f.spec) &&
          (!degree || r.degree === degree) && (!gender || (gender === 'female') === (r.student?.gender === 'female')) &&
          (!this.f.grade || this.gradeOf(r) === this.f.grade) &&
          (!featured || (featured === 'yes') === !!r.project?.is_featured) && (!region || r.student?.region === region)
        })
        .map((r) => {
          const label = this.gradeOf(r)
          return {
            ...r,
            teamId: r.team?.id,
            rank: this.rank[r.id],
            name: r.student?.name || '—',
            number: r.student?.university_number || '—',
            gender: r.student?.gender === 'female' ? 'طالبة' : 'طالب',
            section: r.team?.section ? `شعبة ${r.team.section}` : r.team?.name || '—',
            projectName: r.project?.name || '—',
            featured: !!r.project?.is_featured,
            featuredBy: r.project?.featured_by || '',
            supName: r.supervisor?.name || '',
            supId: r.supervisor?.id ?? null,
            degree: DEGREES[r.degree] || '—',
            supScore: r.supervisor_score,
            comScore: r.committee_score,
            score: r.score,
            gradeLabel: label,
            variant: GRADE_VARIANTS[label] || 'neutral'
          }
        })
    },
    statusCount() {
      return (k) => this.groupsWithStatus.filter((g) => g.ev.status === k).length
    },
    avg() {
      const scored = this.results.filter((r) => this.isDone(r))
      return scored.length ? Math.round(scored.reduce((n, r) => n + Number(r.score), 0) / scored.length) : '—'
    }
  },

  async created() {
    useTeamsStore().fetchOrgCatalog().catch(reportFailure('تعذّر تحميل الأقسام والتخصصات'))
    const [groups] = reportRejected('تعذّر تحميل بيانات التقييم', await Promise.allSettled([fetchGroups(), this.loadResults(), this.loadExamining()]))
    this.groups = groups.value || []
    if (groups.status === 'rejected') this.$toast?.error(`تعذّر تحميل المجموعات: ${groups.reason?.normalized?.message}`)
    if (!this.isStaff && !this.ownGroups.length && this.examining.length) this.mode = 'examining'
    this.loading = false
  },

  methods: {
    grade,

    openPerson(kind, id, name) {
      if (!id) return
      this.profile = { open: true, kind, id, name }
    },

    async loadResults() {
      try {
        const { data } = await api.get('/evaluations')
        this.results = data.data || data
      } catch (err) {
        this.$toast?.error(`تعذّر تحميل نتائج التقييمات: ${err.normalized?.message}`)
      }
    },

    async loadExamining() {
      if (this.isStaff) return
      try {
        const { data } = await api.get('/evaluations/examining')
        this.examining = data
      } catch (err) {
        this.$toast?.error(`تعذّر تحميل المجموعات التي تناقشها: ${err.normalized?.message}`)
      }
    },

    openSheet(teamId) {
      if (teamId) this.$router.push({ name: this.$route.name.replace('-evaluations', '-evaluation-sheet'), params: { teamId } })
    },

    isDone(r) {
      return r.supervisor_score != null && r.committee_score != null
    },

    gradeOf(r) {
      return this.isDone(r) ? grade(r.score) : 'غير مكتمل'
    }
  }
}
</script>

<style scoped>
.evp-modes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.evp-modes button { display: grid; grid-template-columns: 1fr auto; gap: 2px 12px; align-items: center; padding: 16px 18px; border-radius: 4px; text-align: start; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); transition: background-color .25s ease, box-shadow .25s ease; }
.evp-modes button:hover { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ucas-blue) 45%, transparent); }
.evp-modes button.is-active { background: color-mix(in srgb, var(--ucas-blue) 7%, var(--color-surface)); box-shadow: inset -4px 0 0 var(--ucas-blue), inset 0 0 0 1px color-mix(in srgb, var(--ucas-blue) 40%, transparent); }
.evp-modes b { font-size: 16px; font-weight: 800; color: var(--color-text-900); }
.evp-modes small { grid-column: 1; font-size: 13px; color: var(--color-text-600); }
.evp-modes span { grid-area: 1 / 2 / 3; padding: 4px 10px; border-radius: 4px; font-size: 12.5px; font-weight: 700; color: var(--color-surface); background: var(--ucas-blue); }
@media (max-width: 639.98px) { .evp-modes { grid-template-columns: 1fr; } }
</style>
