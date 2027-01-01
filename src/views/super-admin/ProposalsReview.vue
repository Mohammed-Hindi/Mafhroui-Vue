<template>
  <section :class="['gr', 'gr-card', isSupervisor && 'sup-tall-card']">
    <div class="gr-filters" aria-label="تصفية المقترحات">
      <label class="gr-search">
        <Search :size="16" />
        <input :value="f.search" type="search" :placeholder="isSupervisor ? 'بحث بالمشروع أو الفريق أو الشعبة…' : 'بحث بالمشروع أو الفريق أو الشعبة أو المشرف…'" @input="onSearch($event.target.value)">
      </label>
      <label class="gr-pick">
        <select :value="f.status" class="gr-select" aria-label="الحالة" @change="setFilter('status', $event.target.value)">
          <option v-for="t in tabs" :key="t.value" :value="t.value">{{ t.label }} ({{ count(t.value) }})</option>
        </select>
      </label>
      <label v-if="isSupervisor" class="gr-pick">
        <select :value="f.spec" class="gr-select" aria-label="التخصص" @change="setFilter('spec', $event.target.value)">
          <option value="">كل التخصصات</option>
          <option v-for="s in specs" :key="s" :value="s">{{ s }}</option>
        </select>
      </label>
      <label v-if="!isSupervisor" class="gr-pick">
        <select :value="f.degree" class="gr-select" aria-label="الدرجة" @change="setFilter('degree', $event.target.value)">
          <option value="">دبلوم وبكالوريوس</option>
          <option v-for="d in degreeOptions" :key="d.value" :value="d.value">{{ d.label }}</option>
        </select>
      </label>
      <label class="gr-pick">
        <select :value="f.gender" class="gr-select" aria-label="الفئة" @change="setFilter('gender', $event.target.value)">
          <option v-for="g in genderOptions" :key="g.value" :value="g.value">{{ g.label }}</option>
        </select>
      </label>
      <label v-if="!isSupervisor" class="gr-pick">
        <select :value="f.supervisor_id" class="gr-select" aria-label="المشرف" @change="setFilter('supervisor_id', $event.target.value)">
          <option value="">كل المشرفين</option>
          <option v-for="s in supervisors" :key="s.id" :value="s.id">{{ s.name }}</option>
        </select>
      </label>
      <label class="gr-pick gr-pick-rows">
        <select :value="pageSize" class="gr-select" aria-label="عدد الصفوف" @change="pageSize = Number($event.target.value)">
          <option value="25">عرض 25</option>
          <option value="50">عرض 50</option>
          <option value="100">عرض 100</option>
        </select>
      </label>
    </div>

    <div :class="['slide-table-host', isSupervisor && 'sup-tall-slide']">
      <SlideTable :rows="rows" :size="pageSize" label="المقترحات">
        <template #default="{ rows: slideRows }">
          <div class="gr-table-wrap">
            <table class="gr-table pr-table">
              <thead>
                <tr>
                  <th class="hm-center">الشعبة</th><th data-rt-title>المشروع</th><th data-rt-show>الفريق</th><th v-if="!isSupervisor">المشرف</th><th>الدرجة</th><th>تاريخ التقديم</th>
                  <th>الحالة</th><th>مرات الرفض</th><th aria-label="عرض" />
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in slideRows" :key="p.id" class="gr-row" @click="open(p)">
                  <td class="hm-center"><span class="cell-chip">{{ p.team?.section ? `شعبة ${p.team.section}` : '—' }}</span></td>
                  <td><span class="gr-name">{{ p.name }}</span></td>
                  <td class="cell-team">{{ p.team?.name || '—' }}</td>
                  <td v-if="!isSupervisor">{{ p.supervisor?.name || '—' }}</td>
                  <td>{{ DEGREES[p.degree] || '—' }}</td>
                  <td><span class="mono">{{ day(p.created_at) }}</span></td>
                  <td><span :class="['cell-state', STATUS[p.status].tone]">{{ STATUS[p.status].label }}</span></td>
                  <td><span :class="['cell-state', rejectCount(p) && 'is-bad']">{{ rejectCount(p) }}</span></td>
                  <td @click.stop><button type="button" class="pbtn is-outline is-sm" @click="openFile(`/proposals/${p.id}/download`)"><Eye :size="15" /> عرض المقترح</button></td>
                </tr>
                <SkeletonLoader v-if="loading && !rows.length" variant="table" :cols="isSupervisor ? 8 : 9" :rows="5" />
                <tr v-else-if="!rows.length"><td :colspan="isSupervisor ? 8 : 9" class="gr-empty">لا توجد مقترحات مطابقة</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <template #after>
          <div class="gr-sumbar">
            <span>عدد المقترحات: {{ rows.length }}</span>
            <span>بانتظار المراجعة: {{ rows.filter((p) => p.status === 'pending').length }}</span>
            <span>المعتمدة: {{ rows.filter((p) => p.status === 'approved').length }}</span>
            <span>مرات الرفض: {{ rows.reduce((n, p) => n + rejectCount(p), 0) }}</span>
          </div>
        </template>
      </SlideTable>
    </div>

    <BaseModal :model-value="!!view.p" :title="view.p?.name || ''" size="xl" @update:model-value="!$event && close()">
      <div v-if="view.p" class="prd prd-modal">
        <header class="prd-head prd-hero">
          <span class="prd-hero-sec"><small>الشعبة</small><b>{{ view.p.team?.section || '—' }}</b></span>
          <div class="prd-title">
            <span class="prd-hero-line">
              <b>{{ view.p.team?.name || '—' }}</b>
              <span :class="['cell-state', STATUS[view.p.status].tone]">{{ STATUS[view.p.status].label }}</span>
            </span>
            <span class="prd-hero-chips">
              <button v-if="view.p.supervisor" type="button" class="prd-sup-link" :class="supOpen && 'is-open'" :aria-expanded="supOpen" @click="supOpen = !supOpen"><UserRound :size="13" /> {{ view.p.supervisor.name }}</button>
              <span v-else><UserRound :size="13" /> —</span>
              <span><GraduationCap :size="13" /> {{ DEGREES[view.p.degree] || '—' }}</span>
              <span v-for="t in view.p.types || []" :key="t" class="is-type">{{ t }}</span>
            </span>
          </div>
          <div class="prd-head-tools">
            <div v-if="rows.length > 1 && viewIndex > -1" class="prd-nav">
              <span class="pt-muted">المقترح {{ viewIndex + 1 }} من {{ rows.length }}</span>
              <button type="button" class="prd-step" :disabled="viewIndex === 0" aria-label="المقترح السابق" @click="open(rows[viewIndex - 1])"><ChevronRight :size="18" /></button>
              <button type="button" class="prd-step" :disabled="viewIndex === rows.length - 1" aria-label="المقترح التالي" @click="open(rows[viewIndex + 1])"><ChevronLeft :size="18" /></button>
            </div>
            <button type="button" class="pbtn is-outline" @click="openFile(`/proposals/${view.p.id}/download`)"><FileText :size="16" /> ملف المقترح</button>
          </div>
        </header>

        <div v-if="['rejected', 'changes'].includes(view.p.status) && view.p.rejection_reason" class="prd-reject" role="alert">
          <span class="prd-reject-ic"><XCircle :size="20" /></span>
          <div>
            <b>{{ view.p.status === 'changes' ? 'المطلوب تعديله' : 'سبب رفض المقترح' }}</b>
            <p>{{ view.p.rejection_reason }}</p>
          </div>
        </div>

        <div class="prd-body">
          <section v-if="supOpen && view.p.supervisor" class="prd-sec prd-supinfo">
            <h4 class="prd-sec-h"><UserRound :size="17" /> المشرف: {{ view.p.supervisor.name }}
              <button type="button" class="prd-sec-close" aria-label="إغلاق بطاقة المشرف" @click="supOpen = false"><X :size="16" /></button>
            </h4>
            <dl class="prd-sup-kv">
              <div><dt>المقترحات تحت إشرافه</dt><dd>{{ supInfo.count }}</dd></div>
              <div><dt>التخصصات</dt><dd>{{ supInfo.specs.length ? supInfo.specs.join('، ') : '—' }}</dd></div>
            </dl>
            <ul class="prd-sup-groups">
              <li v-for="g in supInfo.groups" :key="g.id" :class="g.id === view.p.id && 'is-current'">
                <span class="cell-chip">شعبة {{ g.section }}</span>
                <span class="prd-sup-proj">{{ g.project }}</span>
                <span :class="['cell-state', STATUS[g.status].tone]">{{ STATUS[g.status].label }}</span>
              </li>
            </ul>
          </section>

          <section :class="['prd-verdict', `is-${view.p.status}`]">
            <header>
              <span class="prd-verdict-ic"><component :is="view.p.status === 'approved' ? CheckCircle2 : view.p.status === 'pending' ? Hourglass : view.p.status === 'changes' ? PencilLine : XCircle" :size="20" /></span>
              <b>{{ { approved: 'تفاصيل الاعتماد', rejected: 'تفاصيل الرفض', changes: 'تفاصيل طلب التعديل', pending: 'قرار المقترح' }[view.p.status] }}</b>
              <span :class="['cell-state', STATUS[view.p.status].tone]">{{ STATUS[view.p.status].label }}</span>
            </header>
            <dl v-if="view.p.status !== 'pending'">
              <div><dt>{{ view.p.status === 'approved' ? 'اعتمده' : 'راجعه' }}</dt><dd>{{ view.p.reviewed_by?.name || '—' }}</dd></div>
              <div><dt>تاريخ القرار</dt><dd class="mono">{{ day(view.p.updated_at) }}</dd></div>
              <div v-if="view.p.rejection_reason" class="is-wide"><dt>{{ view.p.status === 'changes' ? 'المطلوب تعديله' : 'سبب الرفض' }}</dt><dd>{{ view.p.rejection_reason }}</dd></div>
            </dl>
            <form v-else-if="canReviewProposals" class="prd-decide" @submit.prevent="decide('approved')">
              <label class="pfield">
                <span>ملاحظات على المقترح <small>(مطلوبة للرفض وطلب التعديل)</small></span>
                <textarea v-model.trim="draft.projectNote" rows="3" placeholder="مثال: وضّحوا نطاق المشروع والفئة المستهدفة" />
              </label>
              <div class="prd-decide-acts">
                <button type="submit" class="pbtn is-green" :disabled="deciding"><Check :size="16" /> {{ deciding ? 'جارٍ الحفظ…' : 'الموافقة على المقترح' }}</button>
                <button type="button" class="pbtn is-outline" :disabled="!draft.projectNote || deciding" @click="decide('changes')"><PencilLine :size="16" /> طلب تعديل</button>
                <button type="button" class="pbtn is-red" :disabled="!draft.projectNote || deciding" @click="decide('rejected')"><X :size="16" /> رفض المقترح</button>
              </div>
            </form>
            <p v-else class="prd-readonly"><Eye :size="16" /> لديك صلاحية عرض فقط — لا يمكنك اعتماد المقترح أو رفضه. تواصل مع العمادة لتعديل صلاحياتك.</p>
          </section>

          <section v-if="rejections.length || rejectedReports.length" class="prd-sec">
            <h4 class="prd-sec-h"><XCircle :size="17" /> محاولات التقديم والرفض <span class="prd-sec-n">{{ Math.max(rejectCount(view.p), rejections.length) + rejectedReports.length }}</span></h4>
            <div class="pr-meter">
              <span class="pr-meter-label">المحاولات المستخدمة</span>
              <span class="pr-meter-dots" aria-hidden="true">
                <i v-for="n in MAX_ATTEMPTS" :key="n" :class="n <= attemptsUsed && (n <= rejections.length ? 'is-bad' : 'is-on')" />
              </span>
              <b>{{ attemptsUsed }} من {{ MAX_ATTEMPTS }}</b>
            </div>
            <ol v-if="rejections.length" class="pr-rejects">
              <li v-for="(r, i) in rejections" :key="i">
                <header>
                  <span class="pr-attempt-no">{{ i + 1 }}</span>
                  <b>المحاولة {{ i + 1 }}</b>
                  <span :class="['cell-state', r.changes ? 'is-active' : 'is-bad']">{{ r.changes ? 'طلب تعديل' : 'رفض' }}</span>
                  <time>{{ r.at }}</time>
                </header>
                <p class="pr-reject-reason">{{ r.reason || 'بدون سبب مذكور' }}</p>
                <dl class="pr-reject-meta">
                  <div><dt>المراجِع</dt><dd>{{ r.who }}</dd></div>
                  <div v-if="r.submittedAt"><dt>المقترح المقدَّم</dt><dd>{{ r.submittedAt }}<template v-if="r.submittedBy"> · {{ r.submittedBy }}</template></dd></div>
                </dl>
              </li>
            </ol>

            <template v-if="rejectedReports.length">
              <h4 class="pr-h">التقارير المرفوضة</h4>
              <ol class="pr-rejects">
                <li v-for="r in rejectedReports" :key="r.id">
                  <header>
                    <span class="pr-attempt-no">{{ r.no }}</span>
                    <b>التقرير — نسخة {{ r.no }}</b>
                    <span class="cell-state is-bad">رفض {{ rejectedBy(r.info) }}</span>
                    <time>{{ day(r.created_at) }}</time>
                  </header>
                  <p class="pr-reject-reason">{{ r.info.review_note || 'بدون سبب مذكور' }}</p>
                  <dl class="pr-reject-meta">
                    <div><dt>رفعه</dt><dd>{{ r.uploaded_by || '—' }}</dd></div>
                  </dl>
                  <button type="button" class="pr-report-file is-inline" @click="openFile(`/final-reports/${r.id}/download`)"><FileText :size="16" /><span>ملف التقرير المرفوض</span></button>
                </li>
              </ol>
            </template>
          </section>

          <section v-if="view.p.final_reports.length" class="prd-sec">
            <h4 class="prd-sec-h"><Check :size="17" /> التقارير النهائية <span class="prd-sec-n">{{ shownReports.length }}</span></h4>
            <p v-if="!shownReports.length" class="pt-muted">لا يوجد تقرير معتمد بعد.</p>
            <ul v-else class="pr-reports">
              <li v-for="r in shownReports" :key="r.id">
                <span class="pr-attempt-no">{{ r.no }}</span>
                <div>
                  <b>{{ r.status === 'approved' ? 'التقرير المعتمد' : 'بانتظار موافقتك' }} <small class="pt-muted">نسخة {{ r.no }}</small></b>
                  <span class="pt-muted">{{ day(r.created_at) }} · رفعه {{ r.uploaded_by || '—' }}</span>
                  <span v-if="reportInfo(r)" class="pr-review">
                    <span :class="['cell-state', REVIEW[reportInfo(r).review_status || 'pending_supervisor']?.tone]">{{ REVIEW[reportInfo(r).review_status || 'pending_supervisor']?.label }}</span>
                    <span v-if="reportInfo(r).supervisor_reviewer" class="pt-muted">اعتماد المشرف: {{ reportInfo(r).supervisor_reviewer.name }}</span>
                    <span v-if="reportInfo(r).committee_reviewer" class="pt-muted">اعتماد اللجنة: {{ reportInfo(r).committee_reviewer.name }}</span>
                    <span v-if="reportInfo(r).review_note" class="pt-muted">الملاحظة: {{ reportInfo(r).review_note }}</span>
                  </span>
                  <span v-if="isSupervisor && reportInfo(r)?.review_status === 'pending_supervisor'" class="pr-review-act">
                    <input v-model.trim="reportNote" type="text" class="ev-input" placeholder="سبب الرفض (مطلوب عند الرفض)">
                    <button type="button" class="pbtn is-red is-sm" :disabled="reviewing || !reportNote" @click="reviewLatest(r, false)">رفض</button>
                    <button type="button" class="pbtn is-green is-sm" :disabled="reviewing" @click="reviewLatest(r, true)">موافقة ورفع للجنة</button>
                  </span>
                </div>
                <button type="button" class="pr-report-file" @click="openFile(`/final-reports/${r.id}/download`)"><FileText :size="18" /><span>عرض التقرير</span></button>
              </li>
            </ul>
          </section>

          <section v-if="view.history.length" class="prd-sec">
            <h4 class="prd-sec-h"><FileText :size="17" /> سجل التقديم</h4>
            <ol class="tl-log">
              <li v-for="(h, i) in view.history" :key="i">
                <span class="tl-dot" /><span><b>{{ h.who }}</b> {{ h.action }}</span><span class="pt-muted">{{ h.at }}</span>
              </li>
            </ol>
          </section>
        </div>
      </div>
    </BaseModal>
  </section>
</template>

<script>
import { reportFailure } from '@/utils/reportFailure'
import { markRaw } from 'vue'
import { Search, X, Check, Eye, FileText, PencilLine, ChevronLeft, ChevronRight, Layers, Hourglass, CheckCircle2, XCircle, UserRound, GraduationCap } from 'lucide-vue-next'
import SlideTable from '@/components/ui/SlideTable.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import api from '@/services/api'
import { useTeamsStore } from '@/stores/teams.store'
import { useUiStore } from '@/stores/ui.store'
import { DEGREES } from '@/utils/progressData'
import { REVIEW, rejectedBy, reviewReport } from '@/utils/finalReport'
import { PROPOSAL_CHANGES_PREFIX } from '@/utils/constants'
import { mapState } from 'pinia'
import { useAuthStore } from '@/stores/auth.store'

const STATUS = {
  pending: { label: 'قيد المراجعة', tone: 'is-active' },
  approved: { label: 'معتمد', tone: 'is-done' },
  changes: { label: 'يحتاج تعديل', tone: 'is-bad' },
  rejected: { label: 'مرفوض', tone: 'is-bad' }
}
const CHANGES_PREFIX = PROPOSAL_CHANGES_PREFIX
const MAX_ATTEMPTS = 3
const HISTORY = { submit: 'قدّم المقترح', resubmit: 'أعاد تقديم المقترح', reject: 'رفض المقترح' }
const EMPTY = { status: '', degree: '', gender: '', supervisor_id: '', search: '', spec: '' }
const specOf = (p) => p.specialization || ''
const fmt = (v) => (v ? new Date(v).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }) : '')

export default {
  name: 'ProposalsReview',

  components: { Search, X, Check, Eye, FileText, PencilLine, ChevronLeft, ChevronRight, XCircle, UserRound, GraduationCap, BaseModal, SlideTable },

  data() {
    return {
      DEGREES, STATUS, MAX_ATTEMPTS,
      CheckCircle2: markRaw(CheckCircle2), Hourglass: markRaw(Hourglass), PencilLine: markRaw(PencilLine), XCircle: markRaw(XCircle),
      all: [],
      loading: true,
      pageSize: 25,
      supOpen: false,
      f: { ...EMPTY },
      deciding: false,
      view: { tab: 'proposal', p: null, loading: false, history: [], raw: [] },
      draft: { projectNote: '' },
      REVIEW,
      rejectedBy,
      reports: [],
      reportNote: '',
      reviewing: false,
      tabs: [
        { value: '', label: 'الكل', icon: markRaw(Layers) },
        { value: 'pending', label: 'بانتظار المراجعة', icon: markRaw(Hourglass) },
        { value: 'changes', label: 'يحتاج تعديل', icon: markRaw(PencilLine) },
        { value: 'approved', label: 'المعتمدة', icon: markRaw(CheckCircle2) },
        { value: 'rejected', label: 'المرفوضة', icon: markRaw(XCircle) }
      ]
    }
  },

  computed: {
    ...mapState(useAuthStore, ['userRole', 'user', 'canReviewProposals']),
    ...mapState(useTeamsStore, ['specializationFilterOptions']),
    rows() {
      return this.all.filter((p) => this.passes(p, this.f))
    },
    specs() {
      return this.specializationFilterOptions.map((o) => o.value)
    },
    degreeOptions() {
      const present = new Set(this.baseExcept('degree').map((p) => String(p.degree)))
      return Object.entries(DEGREES).filter(([k]) => present.has(String(k))).map(([value, label]) => ({ value, label }))
    },
    genderOptions() {
      const g = new Set()
      this.baseExcept('gender').forEach((p) => (p.members || []).forEach((m) => m.gender && g.add(m.gender)))
      const opts = [{ value: '', label: 'طلاب وطالبات' }]
      if (g.has('male')) opts.push({ value: 'male', label: 'طلاب' })
      if (g.has('female')) opts.push({ value: 'female', label: 'طالبات' })
      return opts
    },
    supInfo() {
      const sid = this.view.p?.supervisor?.id
      if (!sid) return { count: 0, specs: [], groups: [] }
      const list = this.all.filter((p) => p.supervisor?.id === sid)
      return {
        count: list.length,
        specs: [...new Set(list.map(specOf).filter(Boolean))],
        groups: list.map((p) => ({ id: p.id, section: p.team?.section || '—', project: p.name, status: p.status }))
      }
    },
    isSupervisor() {
      return this.userRole === 'supervisor'
    },
    viewIndex() {
      return this.view.p ? this.rows.findIndex((r) => r.id === this.view.p.id) : -1
    },
    supervisors() {
      const map = new Map()
      this.baseExcept('supervisor_id').forEach((p) => p.supervisor && map.set(p.supervisor.id, p.supervisor))
      return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'ar'))
    },
    reportVersions() {
      const list = this.view.p?.final_reports || []
      return list.map((r, i) => {
        const info = this.reportInfo(r)
        return { ...r, no: list.length - i, info, status: info?.review_status || 'pending_supervisor' }
      })
    },
    rejectedReports() {
      return this.reportVersions.filter((r) => r.status === 'rejected')
    },
    shownReports() {
      return this.reportVersions.filter((r, i) => r.status === 'approved' || (this.isSupervisor && i === 0 && r.status === 'pending_supervisor'))
    },
    attemptsUsed() {
      const subs = this.view.raw.filter((h) => ['submit', 'resubmit'].includes(h.action)).length
      return Math.min(MAX_ATTEMPTS, Math.max(subs, this.rejections.length + (this.view.p?.status === 'pending' ? 1 : 0), 1))
    },

    rejections() {
      const list = this.view.raw.map((h, i) => ({ h, i })).filter(({ h }) => h.action === 'reject').map(({ h, i }) => {
        const reason = h.meta?.reason || ''
        const changes = reason.startsWith(CHANGES_PREFIX)
        const sub = this.view.raw.slice(0, i).reverse().find((x) => ['submit', 'resubmit'].includes(x.action))
        return { changes, reason: changes ? reason.slice(CHANGES_PREFIX.length) : reason, who: h.user?.name || '—', at: fmt(h.created_at), submittedAt: sub ? fmt(sub.created_at) : '', submittedBy: sub?.user?.name || '' }
      })
      const p = this.view.p
      if (!list.length && p && ['rejected', 'changes'].includes(p.status) && p.rejection_reason) {
        list.push({ changes: p.status === 'changes', reason: p.rejection_reason, who: '—', at: fmt(p.updated_at) })
      }
      return list
    }
  },

  watch: {
    '$route.query.proposal'(id) {
      if (!id && this.view.p) this.view = { tab: 'proposal', p: null, loading: false, history: [], raw: [] }
    }
  },

  async created() {
    useTeamsStore().fetchOrgCatalog().catch(reportFailure('تعذّر تحميل الأقسام والتخصصات'))
    await this.reload()
    const id = Number(this.$route.query.proposal)
    const p = id && this.all.find((x) => x.id === id)
    if (p) this.open(p)
  },

  methods: {
    day: (v) => (v ? String(v).slice(0, 10) : '—'),

    rejectCount(p) {
      return p.rejection_count || (['rejected', 'changes'].includes(p.status) ? 1 : 0)
    },

    count(status) {
      const list = this.baseExcept('status')
      return status ? list.filter((p) => p.status === status).length : list.length
    },

    passes(p, f) {
      if (f.status && p.status !== f.status) return false
      if (f.degree && String(p.degree) !== String(f.degree)) return false
      if (f.spec && specOf(p) !== f.spec) return false
      if (f.supervisor_id && String(p.supervisor?.id) !== String(f.supervisor_id)) return false
      if (f.gender && !(p.members || []).some((m) => m.gender === f.gender)) return false
      const q = (f.search || '').trim()
      if (q && !`${p.name} ${p.team?.name || ''} ${p.team?.section || ''} ${p.supervisor?.name || ''} ${specOf(p)}`.includes(q)) return false
      return true
    },

    baseExcept(key) {
      const f = { ...this.f, [key]: '' }
      return this.all.filter((p) => this.passes(p, f))
    },

    mine(list) {
      return this.isSupervisor ? list.filter((p) => p.supervisor?.id === this.user?.id) : list
    },

    async reload() {
      this.loading = true
      try {
        const { data } = await api.get('/proposals')
        this.all = this.mine(Array.isArray(data) ? data : data.data || [])
      } catch (err) {
        this.all = []
        reportFailure('تعذّر تحميل المقترحات')(err)
      } finally {
        this.loading = false
      }
      useUiStore().fetchPendingProposals()
    },

    setFilter(key, value) {
      this.f = { ...this.f, [key]: value }
    },

    onSearch(value) {
      clearTimeout(this.searchTimer)
      this.searchTimer = setTimeout(() => { this.f = { ...this.f, search: value.trim() } }, 300)
    },

    reportInfo(r) {
      return this.reports.find((x) => x.id === r.id) || null
    },

    async loadReports(p) {
      this.reports = []
      if (!p.project_id || !p.final_reports?.length) return
      try {
        const { data } = await api.get(`/projects/${p.project_id}/final-reports`)
        if (this.view.p?.id === p.id) this.reports = data.data || data
      } catch (err) {
        this.$toast?.error(`لم تُحمَّل التقارير النهائية: ${err.normalized?.message}`)
      }
    },

    async reviewLatest(r, approve) {
      this.reviewing = true
      try {
        await reviewReport(r.id, approve, approve ? null : this.reportNote)
        this.reportNote = ''
        this.$toast?.success(approve ? 'تمت الموافقة ورُفع التقرير للجنة الإشراف' : 'تم رفض التقرير')
        await this.loadReports(this.view.p)
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر حفظ القرار')
      } finally {
        this.reviewing = false
      }
    },

    async open(p) {
      this.supOpen = false
      this.view = { tab: 'proposal', p, loading: true, history: [], raw: [] }
      this.loadReports(p)
      api.get(`/proposals/${p.id}`).then(({ data }) => {
        const d = data.data || data
        if (this.view.p?.id === p.id) this.view.p = { ...this.view.p, reviewed_by: d.reviewed_by }
      }).catch(reportFailure('تعذّر تحميل اسم المراجع'))
      this.draft = { projectNote: '' }
      if (String(this.$route.query.proposal) !== String(p.id)) this.$router[this.$route.query.proposal ? 'replace' : 'push']({ query: { ...this.$route.query, proposal: p.id } })
      try {
        const { data } = await api.get(`/proposals/${p.id}/history`)
        if (this.view.p?.id !== p.id) return
        this.view.raw = data.data || data
        this.view.history = this.view.raw.map((h) => ({ who: h.user?.name || '—', action: HISTORY[h.action] || h.action, at: fmt(h.created_at) }))
      } catch (err) {
        this.$toast?.error(`لم يُحمَّل سجل التقديم: ${err.normalized?.message}`)
      } finally {
        this.view.loading = false
      }
    },

    close() {
      this.view = { tab: 'proposal', p: null, loading: false, history: [], raw: [] }
      const { proposal, ...query } = this.$route.query
      if (proposal) this.$router.replace({ query })
    },

    openFile(path) {
      useTeamsStore().openProtectedFile(path).catch(() => {})
    },

    async decide(status) {
      const p = this.view.p
      if (status === 'approved' && !window.confirm(`اعتماد مقترح "${p.name}"؟`)) return
      const reason = this.draft.projectNote
      this.deciding = true
      try {
        if (status === 'approved') await api.post(`/proposals/${p.id}/approve`)
        else await api.post(`/proposals/${p.id}/reject`, { rejection_reason: status === 'changes' ? CHANGES_PREFIX + reason : reason })
        this.$toast?.success(`${STATUS[status].label}: ${p.name} — أُرسل إشعار للفريق والمشرف`)
        await this.reload()
        const fresh = this.all.find((x) => x.id === p.id)
        if (fresh) this.view.p = fresh
      } catch (err) {
        this.$toast?.error(err.normalized?.message || 'تعذّر حفظ القرار')
      } finally {
        this.deciding = false
      }
    }
  }
}
</script>
