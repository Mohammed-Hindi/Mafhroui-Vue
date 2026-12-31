<template>
  <div class="dash hd-page aq-page">
    <nav class="aq-stages" aria-label="مرحلة المشروع">
      <button v-for="s in stageTabs" :key="s.value" type="button" :class="[`is-${toneOf(s.value)}`, stage === s.value && 'is-active']" :aria-pressed="stage === s.value" @click="stage = s.value">
        <b class="mono">{{ s.count }}</b><span>{{ s.label }}</span>
      </button>
    </nav>

    <section class="aq-filters">
      <label class="rv-search aq-q"><Search :size="16" /><input v-model.trim="q" type="search" placeholder="اسم المشروع، الشعبة، المشرف، الطالب، المناقش"></label>
      <select v-model="spec" class="gr-select" aria-label="التخصص">
        <option value="">كل التخصصات</option>
        <option v-for="s in specs" :key="s" :value="s">{{ s }}</option>
      </select>
      <button type="button" :class="['aq-mine', mineOnly && 'is-active']" :aria-pressed="mineOnly" @click="mineOnly = !mineOnly">بانتظار قراري ({{ mineCount }})</button>
    </section>

    <section class="aq-card">
      <header class="aq-head">
        <div>
          <h3>مشاريع لم تُؤرشف بعد</h3>
          <p>يدخل المشروع الأرشيف تلقائيًا حين يوافق آخر عضو في لجنة المناقشة على التقرير المعتمد.</p>
        </div>
        <label v-if="manages && selectable.length" class="aq-all">
          <input type="checkbox" :checked="allPicked" :indeterminate.prop="!!pickedItems.length && !allPicked" @change="toggleAll">
          تحديد الكل ({{ selectable.length }})
        </label>
      </header>

      <form v-if="pickedItems.length" class="aq-bar" @submit.prevent="archive">
        <b>عدد المشاريع المحددة: {{ pickedItems.length }}</b>
        <label v-if="unapproved" class="aq-reason">
          <span>{{ unapproved === pickedItems.length ? 'لم تكتمل موافقة لجنة المناقشة.' : `لم تكتمل موافقة لجنة المناقشة على ${unapproved} منها.` }} اكتب سبب الأرشفة، ويُحفظ في سجل الحركات:</span>
          <input v-model.trim="reason" type="text" class="ev-input" maxlength="500" placeholder="خمسة أحرف على الأقل">
        </label>
        <div class="aq-bar-act">
          <button type="button" class="pbtn is-outline is-sm" @click="picked = []">إلغاء التحديد</button>
          <button type="submit" class="pbtn is-green is-sm" :disabled="saving || (unapproved > 0 && reason.length < 5)"><Archive :size="15" /> {{ saving ? 'جارٍ الأرشفة…' : 'أرشفة المحدد' }}</button>
        </div>
        <div v-if="saveError" class="aq-error"><ErrorDetails :info="saveError" /></div>
      </form>

      <SkeletonLoader v-if="loading" variant="list" :rows="8" />
      <div v-else-if="error" class="aq-error"><ErrorDetails :info="error" /></div>
      <EmptyState v-else-if="!shown.length" :icon="FolderClock" title="لا توجد مشاريع هنا" :description="items.length ? 'غيّر المرحلة أو البحث لعرض باقي المشاريع.' : 'كل مشاريع هذا الفصل مؤرشفة أو لم تُسجَّل مشاريع بعد.'" />
      <SlideTable v-else :rows="shown" :size="25" label="المشاريع">
        <template #default="{ rows }">
          <ol class="aq-list">
            <li v-for="p in rows" :key="p.id" :class="['aq-item', `is-${toneOf(p.stage)}`, open === p.id && 'is-open']">
              <div class="aq-line">
                <input v-if="manages" v-model="picked" type="checkbox" :value="p.id" :disabled="p.archivable === 'no'" :aria-label="`تحديد ${p.name || p.team.name}`" :title="p.archivable === 'no' ? p.missing : ''">
                <button type="button" class="aq-row" :aria-expanded="open === p.id" @click="toggle(p)">
                  <span class="aq-name"><b>{{ p.name || 'لم يُسجَّل اسم المشروع' }}</b><small>شعبة {{ p.team.section || '—' }}، {{ p.specialization?.name || 'بلا تخصص' }}</small></span>
                  <span class="aq-sup"><small>المشرف</small>{{ p.supervisor?.name || 'غير محدد' }}</span>
                  <span class="aq-stage"><b>{{ p.stage_label }}</b><small>{{ p.missing || 'اكتملت الموافقات' }}</small></span>
                  <ChevronDown :size="17" class="aq-arrow" />
                </button>
              </div>

              <div v-if="open === p.id" class="aq-more">
                <ol class="aq-steps" aria-label="مسار المشروع إلى الأرشيف">
                  <li v-for="s in stepsOf(p)" :key="s.label" :class="`is-${s.state}`"><b>{{ s.label }}</b><small>{{ s.info }}</small></li>
                </ol>

                <div v-if="p.stage === 'changes'" class="aq-note"><b>التعديلات المطلوبة</b>{{ p.report.review_note }}</div>

                <section>
                  <h4 class="aq-sub">ملفات المشروع</h4>
                  <ReportFiles :report="p.report" />
                </section>

                <section v-if="p.can_review" class="aq-review">
                  <h4 class="aq-sub">{{ p.stage === 'supervisor' ? 'موافقتك مشرفًا على التقرير النهائي' : 'اعتماد لجنة الإشراف للتقرير النهائي' }}</h4>
                  <textarea v-model.trim="note" rows="2" maxlength="2000" placeholder="التعديلات المطلوبة، وهي إلزامية عند الإعادة للطلاب" aria-label="التعديلات المطلوبة" />
                  <div class="aq-bar-act">
                    <button type="button" class="pbtn is-outline is-sm" :disabled="saving || !note" @click="review(p, false)">إعادة للطلاب</button>
                    <button type="button" class="pbtn is-green is-sm" :disabled="saving" @click="review(p, true)">{{ p.stage === 'supervisor' ? 'موافقة ورفع للجنة الإشراف' : 'اعتماد التقرير' }}</button>
                  </div>
                </section>

                <ArchiveApprovals :item="p" @updated="replace" />

                <p class="aq-team"><b>الطلبة:</b> {{ p.members.join('، ') || 'لا يوجد طلاب' }}</p>
              </div>
            </li>
          </ol>
        </template>
      </SlideTable>
    </section>
  </div>
</template>

<script>
import { mapState } from 'pinia'
import { Archive, ChevronDown, FolderClock, Search } from 'lucide-vue-next'
import ArchiveApprovals from '@/components/shared/ArchiveApprovals.vue'
import ReportFiles from '@/components/shared/ReportFiles.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorDetails from '@/components/ui/ErrorDetails.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import SlideTable from '@/components/ui/SlideTable.vue'
import api from '@/services/api'
import { useAuthStore } from '@/stores/auth.store'
import { reviewReport } from '@/utils/finalReport'
import { formatDate } from '@/utils/formatters'

const STAGES = [
  { value: 'ready', label: 'جاهز للأرشفة' },
  { value: 'examiners', label: 'بانتظار لجنة المناقشة' },
  { value: 'discussion', label: 'بانتظار المناقشة' },
  { value: 'committee', label: 'بانتظار لجنة الإشراف' },
  { value: 'supervisor', label: 'بانتظار المشرف' },
  { value: 'changes', label: 'تعديلات مطلوبة' },
  { value: 'report', label: 'لم يُرفع التقرير' },
  { value: 'proposal', label: 'المقترح لم يُعتمد' }
]
const TONES = { ready: 'ok', changes: 'bad', examiners: 'now', discussion: 'now', committee: 'now', supervisor: 'now' }

export default {
  name: 'ArchiveQueue',

  components: { Archive, ArchiveApprovals, ChevronDown, EmptyState, ErrorDetails, ReportFiles, Search, SkeletonLoader, SlideTable },

  data() {
    return { FolderClock, items: [], loading: true, error: null, stage: '', q: '', spec: '', mineOnly: false, open: null, note: '', picked: [], reason: '', saving: false, saveError: null }
  },

  computed: {
    ...mapState(useAuthStore, ['userRole']),

    manages() {
      return ['committee', 'super_admin'].includes(this.userRole)
    },

    specs() {
      return [...new Set(this.items.map((p) => p.specialization?.name).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar'))
    },

    mineCount() {
      return this.items.filter(this.waitsForMe).length
    },

    matching() {
      return this.items.filter((p) =>
        (!this.spec || p.specialization?.name === this.spec) &&
        (!this.mineOnly || this.waitsForMe(p)) &&
        (!this.q || [p.name, p.team.name, p.team.section, p.supervisor?.name, ...p.members, ...p.approvals.map((a) => a.examiner)].join(' ').includes(this.q))
      )
    },

    stageTabs() {
      const count = (value) => this.matching.filter((p) => p.stage === value).length
      return [{ value: '', label: 'الكل', count: this.matching.length }, ...STAGES.map((s) => ({ ...s, count: count(s.value) }))]
    },

    shown() {
      return this.stage ? this.matching.filter((p) => p.stage === this.stage) : this.matching
    },

    selectable() {
      return this.shown.filter((p) => p.archivable !== 'no')
    },

    pickedItems() {
      return this.items.filter((p) => this.picked.includes(p.id))
    },

    unapproved() {
      return this.pickedItems.filter((p) => p.archivable === 'reason').length
    },

    allPicked() {
      return this.selectable.length > 0 && this.selectable.every((p) => this.picked.includes(p.id))
    }
  },

  async created() {
    await this.load()
    const target = this.items.find((p) => String(p.id) === String(this.$route.query.project || ''))
    if (target) this.open = target.id
  },

  methods: {
    async load() {
      try {
        const { data } = await api.get('/projects/awaiting-archive')
        this.items = data
      } catch (err) {
        this.error = err.normalized
      } finally {
        this.loading = false
      }
    },

    toneOf(stage) {
      return TONES[stage] || 'idle'
    },

    waitsForMe(p) {
      return p.can_review || p.approvals.some((a) => a.can_decide && a.decision !== 'approved')
    },

    toggle(p) {
      this.open = this.open === p.id ? null : p.id
      this.note = ''
    },

    toggleAll() {
      const ids = this.selectable.map((p) => p.id)
      this.picked = this.allPicked ? this.picked.filter((id) => !ids.includes(id)) : [...new Set([...this.picked, ...ids])]
    },

    stepsOf(p) {
      const r = p.report
      const approved = p.approvals.filter((a) => a.decision === 'approved').length
      const order = ['report', 'supervisor', 'committee', 'examiners', 'ready']
      const at = { proposal: 0, report: 0, supervisor: 1, committee: 2, discussion: 3, examiners: 3, ready: 4 }[p.stage]
      const rejectedAt = r?.rejected_by ? 3 : r?.committee_reviewed_at ? 2 : 1
      const state = (i) => (p.stage === 'changes' ? (i < rejectedAt ? 'done' : i === rejectedAt ? 'bad' : 'todo') : i < at ? 'done' : i === at ? 'current' : 'todo')
      const info = [
        r ? formatDate(r.created_at) : 'لم يُرفع',
        r?.supervisor_reviewer ? `${r.supervisor_reviewer.name}، ${formatDate(r.supervisor_reviewed_at)}` : p.supervisor?.name || '',
        r?.committee_reviewer ? `${r.committee_reviewer.name}، ${formatDate(r.committee_reviewed_at)}` : '',
        p.approvals.length ? `${approved} من ${p.approvals.length}${p.discussion && !p.discussion.held ? `، المناقشة ${p.discussion.date}` : ''}` : 'لم يُحدَّد المناقشون',
        ''
      ]
      return ['رفع التقرير', 'موافقة المشرف', 'اعتماد لجنة الإشراف', 'موافقة لجنة المناقشة', 'الأرشيف'].map((label, i) => ({ key: order[i], label, info: info[i], state: state(i) }))
    },

    replace(item) {
      const i = this.items.findIndex((p) => p.id === item.id)
      if (i === -1) return
      if (item.stage === 'archived') {
        this.items.splice(i, 1)
        this.picked = this.picked.filter((id) => id !== item.id)
        this.open = null
      } else this.items.splice(i, 1, item)
    },

    async review(p, approve) {
      this.saving = true
      try {
        await reviewReport(p.report.id, approve, approve ? null : this.note)
        const { data } = await api.get(`/projects/${p.id}/archive`)
        this.replace(data)
        this.note = ''
        this.$toast?.success(approve ? (p.stage === 'supervisor' ? 'رُفع التقرير للجنة الإشراف' : 'اعتُمد التقرير، وأُبلغت لجنة المناقشة') : 'أُعيد التقرير للطلاب')
      } catch (err) {
        this.$toast?.error(err.normalized?.message)
      } finally {
        this.saving = false
      }
    },

    async archive() {
      this.saving = true
      this.saveError = null
      try {
        const { data } = await api.post('/projects/archive', { ids: this.picked, reason: this.unapproved ? this.reason : null })
        this.items = this.items.filter((p) => !this.picked.includes(p.id))
        this.picked = []
        this.reason = ''
        this.$toast?.success(data.archived === 1 ? 'أُضيف المشروع إلى الأرشيف' : `أُضيفت المشاريع المحددة إلى الأرشيف، عددها ${data.archived}`)
      } catch (err) {
        this.saveError = err.normalized
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style scoped>
.aq-page { display: flex; flex-direction: column; gap: 14px; }
.aq-stages { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 8px; }
.aq-stages button { display: flex; flex-direction: column; gap: 2px; padding: 12px; border-radius: 4px; text-align: start; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); transition: background-color .25s ease, box-shadow .25s ease; }
.aq-stages button:hover { box-shadow: inset 0 0 0 1px var(--tone); }
.aq-stages button.is-active { background: color-mix(in srgb, var(--tone) 9%, var(--color-surface)); box-shadow: inset 0 -3px 0 var(--tone), inset 0 0 0 1px color-mix(in srgb, var(--tone) 45%, transparent); }
.aq-stages b { font-size: 20px; font-weight: 800; color: var(--color-text-900); }
.aq-stages span { font-size: 13px; font-weight: 600; color: var(--color-text-600); }
.is-idle { --tone: var(--color-text-400); }
.is-now { --tone: var(--ucas-blue); }
.is-ok { --tone: var(--ucas-green); }
.is-bad { --tone: var(--color-error); }

.aq-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 14px; border-radius: 4px; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); }
.aq-q { flex: 1 1 320px; max-width: none; height: 42px; }
.aq-filters .gr-select { flex: 0 1 240px; min-width: 0; }
.aq-mine { height: 42px; padding-inline: 14px; border-radius: 4px; font-size: 13px; font-weight: 700; color: var(--color-text-600); background: var(--color-bg); transition: background-color .2s ease, color .2s ease; }
.aq-mine:hover { color: var(--ucas-blue); }
.aq-mine.is-active { color: var(--color-surface); background: var(--ucas-blue); }

.aq-card { border-radius: 4px; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); }
.aq-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 18px; border-bottom: 1px solid var(--color-border); }
.aq-head h3 { font-size: 18px; font-weight: 800; color: var(--color-text-900); }
.aq-head p { font-size: 13px; color: var(--color-text-600); }
.aq-all { display: inline-flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 700; color: var(--color-text-700); cursor: pointer; }
.aq-page input[type="checkbox"] { width: 18px; height: 18px; flex: none; accent-color: var(--ucas-blue); }
.aq-page input[type="checkbox"]:disabled { opacity: .4; }

.aq-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; padding: 14px 18px; border-bottom: 1px solid var(--color-border); background: color-mix(in srgb, var(--ucas-blue) 6%, var(--color-surface)); box-shadow: inset -4px 0 0 var(--ucas-blue); }
.aq-bar > b { font-size: 14px; color: var(--color-text-900); }
.aq-reason { flex: 1 1 360px; display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: var(--color-text-700); }
.aq-reason .ev-input { flex: none; }
.aq-bar-act { display: flex; flex-wrap: wrap; gap: 8px; margin-inline-start: auto; }
.aq-error { flex: 1 1 100%; padding: 14px 18px; }

.aq-item { border-top: 1px solid var(--color-border-soft); border-inline-start: 3px solid var(--tone); }
.aq-item:first-child { border-top: 0; }
.aq-line { display: flex; align-items: center; gap: 4px; padding-inline-start: 18px; transition: background-color .2s ease; }
.aq-line:hover, .is-open > .aq-line { background: var(--color-bg); }
.aq-row { flex: 1; min-width: 0; display: grid; grid-template-columns: minmax(200px, 1.5fr) minmax(130px, .9fr) minmax(220px, 1.8fr) 20px; gap: 16px; align-items: center; padding: 14px; text-align: start; }
.aq-row b { display: block; font-size: 14px; font-weight: 700; color: var(--color-text-900); overflow-wrap: anywhere; }
.aq-row small { display: block; font-size: 12.5px; line-height: 1.6; color: var(--color-text-600); }
.aq-sup { font-size: 13.5px; color: var(--color-text-900); }
.aq-stage b { color: color-mix(in srgb, var(--tone) 80%, var(--color-text-900)); }
.aq-arrow { color: var(--color-text-400); transition: transform .25s ease; }
.is-open .aq-arrow { transform: rotate(180deg); }

.aq-more { display: flex; flex-direction: column; gap: 18px; padding: 8px 18px 20px; background: var(--color-bg); }
.aq-sub { margin-bottom: 10px; font-size: 15px; font-weight: 800; color: var(--color-text-900); }
.aq-steps { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
.aq-steps li { --step: var(--color-border); padding: 12px 10px 8px; background: var(--color-surface); box-shadow: inset 0 4px 0 var(--step); }
.aq-steps li.is-done { --step: var(--ucas-green); }
.aq-steps li.is-current { --step: var(--ucas-blue); }
.aq-steps li.is-bad { --step: var(--color-error); }
.aq-steps b { display: block; font-size: 13.5px; font-weight: 700; color: var(--color-text-900); }
.aq-steps .is-todo b { color: var(--color-text-600); }
.aq-steps small { font-size: 12.5px; color: var(--color-text-600); }
.aq-note { padding: 12px 16px; border-radius: 4px; font-size: 14px; line-height: 1.8; color: var(--color-text-900); white-space: pre-line; background: var(--color-surface); box-shadow: inset -4px 0 0 var(--color-error), inset 0 0 0 1px var(--color-border); }
.aq-note b { display: block; font-size: 13px; color: var(--color-text-600); }
.aq-review { display: flex; flex-direction: column; gap: 8px; padding: 16px; border-radius: 4px; background: var(--color-surface); box-shadow: inset -4px 0 0 var(--ucas-blue), inset 0 0 0 1px var(--color-border); }
.aq-review .aq-sub { margin-bottom: 0; }
.aq-review textarea { width: 100%; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: 4px; font: inherit; font-size: 14px; color: var(--color-text-900); background: var(--color-surface); }
.aq-review textarea:focus { outline: 0; border-color: var(--ucas-blue); }
.aq-team { font-size: 13.5px; line-height: 1.8; color: var(--color-text-700); }

@media (max-width: 1199.98px) { .aq-stages { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
@media (max-width: 899.98px) {
  .aq-row { grid-template-columns: minmax(0, 1fr) 20px; gap: 8px 12px; }
  .aq-arrow { grid-area: 1 / 2; }
  .aq-sup, .aq-stage { grid-column: 1 / -1; }
  .aq-sup small { display: inline; margin-inline-end: 4px; }
  .aq-steps { grid-template-columns: 1fr; }
  .aq-steps li { padding: 10px 14px; box-shadow: inset -4px 0 0 var(--step); }
}
@media (max-width: 639.98px) {
  .aq-stages { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .aq-stages button { padding: 10px; }
  .aq-filters .gr-select, .aq-mine { flex: 1 1 100%; }
  .aq-bar-act { width: 100%; margin-inline-start: 0; }
  .aq-bar-act .pbtn { flex: 1 1 auto; justify-content: center; }
}
</style>
