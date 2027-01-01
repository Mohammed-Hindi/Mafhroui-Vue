<template>
  <div class="dash hd-page al-page">
    <nav class="al-kinds" aria-label="نوع التعديل">
      <button v-for="k in kindTabs" :key="k.value" type="button" :class="[`is-${toneOf(k.value)}`, f.kind === k.value && 'is-active']" :aria-pressed="f.kind === k.value" @click="setKind(k.value)">
        <b class="mono">{{ k.count.toLocaleString('en') }}</b><span>{{ k.label }}</span>
      </button>
    </nav>

    <section class="al-filters">
      <label class="rv-search al-q">
        <Search :size="16" />
        <input v-model.trim="f.q" type="search" placeholder="اسم الطالب، المشروع، القيمة القديمة أو الجديدة، عنوان IP" @input="searchSoon" @keydown.enter="apply">
      </label>
      <select v-model="f.user_id" class="gr-select" aria-label="من قام بالحركة" @change="apply">
        <option value="">كل المستخدمين</option>
        <optgroup v-for="g in actorGroups" :key="g.role" :label="g.role">
          <option v-for="a in g.items" :key="a.id" :value="a.id">{{ a.name }}</option>
        </optgroup>
      </select>
      <select v-model="f.role" class="gr-select" aria-label="دور المستخدم" @change="apply">
        <option value="">كل الأدوار</option>
        <option v-for="r in ROLES" :key="r.value" :value="r.value">{{ r.label }}</option>
      </select>
      <select v-model="f.action" class="gr-select" aria-label="الحركة" @change="apply">
        <option value="">كل الحركات</option>
        <option v-for="a in shownActions" :key="a.value" :value="a.value">{{ a.label }}</option>
      </select>
      <select v-model="f.entity" class="gr-select" aria-label="العنصر" @change="f.entity_id = ''; apply()">
        <option value="">كل العناصر</option>
        <option v-for="e in options.entities" :key="e.value" :value="e.value">{{ e.label }}</option>
      </select>
      <div class="al-dates">
        <button v-for="r in RANGES" :key="r.label" type="button" :class="isRange(r) && 'is-active'" @click="setRange(r)">{{ r.label }}</button>
        <label>من <input v-model="f.from" type="date" :max="f.to || undefined" @change="apply"></label>
        <label>إلى <input v-model="f.to" type="date" :min="f.from || undefined" @change="apply"></label>
      </div>
      <button v-if="hasFilters" type="button" class="gr-clear" @click="reset"><X :size="15" /> مسح الفلاتر</button>
    </section>

    <section class="al-card">
      <header class="al-head">
        <div>
          <h3>سجل الحركات</h3>
          <p>{{ total.toLocaleString('en') }} حركة{{ pinned ? ` على: ${pinned}` : '' }}</p>
        </div>
        <div class="al-export">
          <button type="button" class="pbtn is-outline is-sm" :disabled="!!exporting || !total" @click="download('log')"><FileText :size="15" /> {{ exporting === 'log' ? 'جارٍ التجهيز…' : 'تنزيل LOG' }}</button>
          <button type="button" class="pbtn is-green is-sm" :disabled="!!exporting || !total" @click="download('xlsx')"><FileSpreadsheet :size="15" /> {{ exporting === 'xlsx' ? 'جارٍ التجهيز…' : 'تنزيل Excel' }}</button>
        </div>
      </header>

      <SkeletonLoader v-if="loading && !rows.length" variant="list" :rows="8" />
      <div v-else-if="error" class="al-error"><ErrorDetails :info="error" /></div>
      <EmptyState v-else-if="!rows.length" :icon="ScrollText" title="لا توجد حركات مطابقة" :description="hasFilters ? 'غيّر الفلاتر أو امسحها لعرض باقي الحركات.' : 'تظهر هنا كل حركة فور حدوثها.'" />
      <ol v-else :key="page" :class="['al-list', loading && 'is-busy']">
        <li class="al-row al-cols" aria-hidden="true">
          <span>الوقت</span><span>المستخدم</span><span>نوع التعديل</span><span>العنصر</span><span>ما الذي تغيّر</span><span />
        </li>
        <li v-for="log in rows" :key="log.id" :class="['al-item', `is-${toneOf(log.kind)}`, open === log.id && 'is-open']">
          <button type="button" class="al-row" :aria-expanded="open === log.id" @click="open = open === log.id ? null : log.id">
            <span class="al-time"><b>{{ time(log.created_at) }}</b><small>{{ formatDate(log.created_at) }}</small></span>
            <span class="al-who"><b>{{ log.actor.name || 'غير مسجّل الدخول' }}</b><small>{{ log.actor.role || 'زائر' }}</small></span>
            <span class="al-kind"><b>{{ log.kind_label }}</b><small v-if="log.action_label !== log.kind_label">{{ log.action_label }}</small></span>
            <span class="al-target"><b>{{ log.label || (log.entity_id ? `رقم ${log.entity_id}` : log.entity_label) }}</b><small>{{ log.entity_label }}</small></span>
            <span class="al-sum">{{ summary(log) }}</span>
            <ChevronDown :size="17" class="al-arrow" />
          </button>
          <div v-if="open === log.id" class="al-more">
            <div v-if="log.changes.length" class="al-diff" role="table" aria-label="القيم قبل التعديل وبعده">
              <div class="al-diff-row is-head" role="row"><span role="columnheader">الحقل</span><span role="columnheader">قبل</span><span role="columnheader">بعد</span></div>
              <div v-for="c in shownChanges(log)" :key="c.field" class="al-diff-row" role="row">
                <b role="rowheader">{{ c.label }}</b>
                <span role="cell" :class="c.from === null ? 'is-empty' : 'is-old'"><small>قبل</small>{{ c.from ?? 'فارغ' }}</span>
                <span role="cell" :class="c.to === null ? 'is-empty' : 'is-new'"><small>بعد</small>{{ c.to ?? 'فارغ' }}</span>
              </div>
            </div>
            <button v-if="log.changes.length > LIMIT && !full" type="button" class="al-all" @click="full = true">عرض كل التغييرات ({{ log.changes.length }})</button>
            <dl class="al-facts">
              <div v-for="d in log.details" :key="d.label + d.value"><dt>{{ d.label }}</dt><dd>{{ d.value }}</dd></div>
              <div><dt>رقم الحركة</dt><dd class="mono">{{ log.id }}</dd></div>
              <div><dt>التاريخ والوقت</dt><dd>{{ formatDate(log.created_at) }}، {{ time(log.created_at, true) }}</dd></div>
              <div v-if="log.ip"><dt>عنوان IP</dt><dd class="mono" dir="ltr">{{ log.ip }}</dd></div>
              <div v-if="log.device"><dt>الجهاز</dt><dd dir="ltr">{{ log.device }}</dd></div>
              <div v-if="log.request"><dt>الطلب</dt><dd class="mono" dir="ltr">{{ log.request }}</dd></div>
            </dl>
            <div class="al-jump">
              <button v-if="log.entity_id" type="button" class="pbtn is-outline is-sm" @click="focusOn({ entity: log.entity, entity_id: log.entity_id }, log.label || log.entity_label)">كل حركات هذا العنصر</button>
              <button v-if="log.actor.id" type="button" class="pbtn is-outline is-sm" @click="focusOn({ user_id: log.actor.id })">كل حركات {{ log.actor.name }}</button>
            </div>
          </div>
        </li>
      </ol>

      <Pagination v-if="lastPage > 1" class="al-pager" :current-page="page" :last-page="lastPage" :total="total" @change="go" />
    </section>
  </div>
</template>

<script>
import { ChevronDown, FileSpreadsheet, FileText, ScrollText, Search, X } from 'lucide-vue-next'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorDetails from '@/components/ui/ErrorDetails.vue'
import Pagination from '@/components/ui/Pagination.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import api from '@/services/api'
import { saveFile } from '@/services/files'
import { formatDate } from '@/utils/formatters'

const EMPTY = { kind: '', q: '', user_id: '', role: '', action: '', entity: '', entity_id: '', from: '', to: '' }
const TONES = { insert: 'insert', update: 'update', delete: 'delete', restore: 'insert' }
const ROLES = [
  { value: 'super_admin', label: 'الإدارة العامة' },
  { value: 'committee', label: 'لجنة الإشراف' },
  { value: 'supervisor', label: 'المشرفون' },
  { value: 'student', label: 'الطلاب' }
]
const RANGES = [{ label: 'اليوم', days: 0 }, { label: 'آخر 7 أيام', days: 6 }, { label: 'آخر 30 يومًا', days: 29 }]
const dayKey = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toLocaleDateString('en-CA')

export default {
  name: 'AuditLogPage',

  components: { ChevronDown, EmptyState, ErrorDetails, FileSpreadsheet, FileText, Pagination, Search, SkeletonLoader, X },

  data() {
    return {
      LIMIT: 30, RANGES, ROLES, ScrollText,
      f: { ...EMPTY },
      options: { kinds: [], actions: [], entities: [], actors: [] },
      rows: [], counts: {}, total: 0, page: 1, lastPage: 1,
      open: null, full: false, pinned: '', loading: true, error: null, exporting: '', timer: null, request: 0
    }
  },

  computed: {
    kindTabs() {
      const all = Object.values(this.counts).reduce((sum, n) => sum + Number(n), 0)
      return [{ value: '', label: 'كل الحركات', count: all }, ...this.options.kinds.map((k) => ({ ...k, count: Number(this.counts[k.value] || 0) }))]
    },
    shownActions() {
      return this.options.actions.filter((a) => !this.f.kind || a.kind === this.f.kind)
    },
    actorGroups() {
      const groups = {}
      this.options.actors.forEach((a) => { (groups[a.role || 'أخرى'] ||= []).push(a) })
      return Object.entries(groups).map(([role, items]) => ({ role, items }))
    },
    params() {
      return Object.fromEntries(Object.entries(this.f).filter(([, value]) => value !== ''))
    },
    hasFilters() {
      return Object.keys(this.params).length > 0
    }
  },

  watch: {
    open() {
      this.full = false
    }
  },

  created() {
    this.load()
    api.get('/audit-logs/filters')
      .then(({ data }) => { this.options = data })
      .catch((err) => this.$toast?.error(`تعذّر تحميل خيارات الفلترة: ${err.normalized?.message}`))
  },

  beforeUnmount() {
    clearTimeout(this.timer)
  },

  methods: {
    formatDate,
    toneOf: (kind) => TONES[kind] || 'plain',

    time(value, seconds = false) {
      return new Date(value).toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', ...(seconds && { second: '2-digit' }) })
    },

    summary(log) {
      if (['insert', 'delete', 'restore'].includes(log.kind) && log.changes.length > 3) return log.details[0] ? `${log.details[0].label}: ${log.details[0].value}` : `${log.changes.length} حقول محفوظة`
      const [first] = log.changes
      if (!first) return log.details.slice(0, 2).map((d) => `${d.label}: ${d.value}`).join('، ')
      const rest = log.changes.length - 1
      const text = first.from === null ? `${first.label}: ${first.to}` : first.to === null ? `${first.label}: حُذف ${first.from}` : `${first.label}: من ${first.from} إلى ${first.to}`
      return rest ? `${text}، و${rest} غيرها` : text
    },

    shownChanges(log) {
      return this.full ? log.changes : log.changes.slice(0, this.LIMIT)
    },

    async load() {
      const request = ++this.request
      this.loading = true
      this.error = null
      try {
        const { data } = await api.get('/audit-logs', { params: { ...this.params, page: this.page } })
        if (request !== this.request) return
        Object.assign(this, { rows: data.data, counts: data.counts, total: data.total, page: data.current_page, lastPage: data.last_page, open: null })
      } catch (err) {
        if (request !== this.request) return
        this.rows = []
        this.error = err.normalized
      } finally {
        if (request === this.request) this.loading = false
      }
    },

    apply() {
      clearTimeout(this.timer)
      if (!this.f.entity_id) this.pinned = ''
      this.page = 1
      this.load()
    },

    searchSoon() {
      clearTimeout(this.timer)
      this.timer = setTimeout(this.apply, 400)
    },

    setKind(kind) {
      this.f.kind = kind
      if (this.f.action && !this.shownActions.some((a) => a.value === this.f.action)) this.f.action = ''
      this.apply()
    },

    isRange(range) {
      return this.f.from === dayKey(range.days) && this.f.to === dayKey(0)
    },

    setRange(range) {
      Object.assign(this.f, this.isRange(range) ? { from: '', to: '' } : { from: dayKey(range.days), to: dayKey(0) })
      this.apply()
    },

    focusOn(filters, name = '') {
      this.f = { ...EMPTY, ...filters }
      this.pinned = name
      this.apply()
    },

    reset() {
      this.focusOn({})
    },

    go(page) {
      this.page = page
      this.load()
    },

    async download(format) {
      this.exporting = format
      try {
        const { data } = await api.get('/audit-logs/export', { params: { ...this.params, format }, responseType: 'blob', timeout: 180000 })
        saveFile(data, `سجل-الحركات-${dayKey(0)}.${format}`)
        this.$toast?.success('نزل السجل بالفلاتر المختارة')
      } catch (err) {
        this.$toast?.error(`تعذّر تنزيل السجل: ${err.normalized?.message}`)
      } finally {
        this.exporting = ''
      }
    }
  }
}
</script>

<style scoped>
.al-page { display: flex; flex-direction: column; gap: 14px; }
.al-kinds { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 8px; }
.al-kinds button { --tone: var(--color-text-600); display: flex; flex-direction: column; gap: 2px; padding: 12px 14px; border-radius: 4px; text-align: start; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); transition: background-color .25s ease, box-shadow .25s ease; }
.al-kinds button:hover { box-shadow: inset 0 0 0 1px var(--tone); }
.al-kinds button.is-active { background: color-mix(in srgb, var(--tone) 9%, var(--color-surface)); box-shadow: inset 0 -3px 0 var(--tone), inset 0 0 0 1px color-mix(in srgb, var(--tone) 45%, transparent); }
.al-kinds b { font-size: 20px; font-weight: 800; color: var(--color-text-900); }
.al-kinds span { font-size: 13px; font-weight: 600; color: var(--color-text-600); }
.is-insert { --tone: var(--ucas-green) !important; }
.is-update { --tone: var(--ucas-blue) !important; }
.is-delete { --tone: var(--color-error) !important; }

.al-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 14px; border-radius: 4px; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); }
.al-q { flex: 1 1 320px; max-width: none; height: 42px; }
.al-filters .gr-select { flex: 1 1 150px; min-width: 0; max-width: 220px; }
.al-dates { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.al-dates button { height: 42px; padding-inline: 14px; border-radius: 4px; font-size: 13px; font-weight: 700; color: var(--color-text-600); background: var(--color-bg); transition: background-color .2s ease, color .2s ease; }
.al-dates button:hover { color: var(--ucas-blue); }
.al-dates button.is-active { color: var(--color-surface); background: var(--ucas-blue); }
.al-dates label { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--color-text-600); }
.al-dates input { height: 42px; padding-inline: 10px; border: 1px solid var(--color-border); border-radius: 4px; font: inherit; color: var(--color-text-900); background: var(--color-surface); }

.al-card { border-radius: 4px; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); }
.al-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 18px; border-bottom: 1px solid var(--color-border); }
.al-head h3 { font-size: 18px; font-weight: 800; color: var(--color-text-900); }
.al-head p { font-size: 13px; color: var(--color-text-600); }
.al-export { display: flex; gap: 8px; }
.al-error { padding: 18px; }

.al-list { transition: opacity .2s ease; }
.al-list.is-busy { opacity: .55; }
.al-row { display: grid; grid-template-columns: 116px minmax(130px, 1fr) minmax(120px, .9fr) minmax(170px, 1.4fr) minmax(200px, 2fr) 20px; gap: 14px; align-items: center; width: 100%; padding: 12px 18px; text-align: start; }
.al-cols { font-size: 13px; font-weight: 700; color: var(--color-text-600); background: var(--color-bg); }
.al-item { --tone: var(--color-text-400); border-top: 1px solid var(--color-border-soft); box-shadow: inset -3px 0 0 var(--tone); }
.al-item > .al-row { transition: background-color .2s ease; }
.al-item > .al-row:hover, .al-item.is-open > .al-row { background: var(--color-bg); }
.al-row b { display: block; font-size: 14px; font-weight: 700; color: var(--color-text-900); overflow-wrap: anywhere; }
.al-row small { display: block; font-size: 12.5px; color: var(--color-text-600); }
.al-kind b { color: color-mix(in srgb, var(--tone) 82%, var(--color-text-900)); }
.al-sum { display: -webkit-box; overflow: hidden; font-size: 13px; line-height: 1.6; color: var(--color-text-700); overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.al-arrow { color: var(--color-text-400); transition: transform .25s ease; }
.is-open .al-arrow { transform: rotate(180deg); }

.al-more { display: flex; flex-direction: column; gap: 14px; padding: 4px 18px 18px; background: var(--color-bg); }
.al-diff { border-radius: 4px; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); }
.al-diff-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) minmax(0, 1.4fr); border-top: 1px solid var(--color-border-soft); }
.al-diff-row.is-head { border-top: 0; font-weight: 700; color: var(--color-text-600); }
.al-diff-row > * { padding: 10px 14px; font-size: 13.5px; line-height: 1.7; white-space: pre-line; overflow-wrap: anywhere; }
.al-diff-row > b { font-weight: 700; color: var(--color-text-700); }
.al-diff-row small { display: none; }
.al-diff .is-old { color: var(--color-text-700); background: color-mix(in srgb, var(--color-error) 6%, transparent); }
.al-diff .is-new { font-weight: 600; color: var(--color-text-900); background: color-mix(in srgb, var(--ucas-green) 10%, transparent); }
.al-diff .is-empty { color: var(--color-text-400); }
.al-all { align-self: start; font-size: 13px; font-weight: 700; color: var(--ucas-blue); }
.al-all:hover { text-decoration: underline; }
.al-facts { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px 20px; }
.al-facts dt { font-size: 12.5px; color: var(--color-text-600); }
.al-facts dd { font-size: 13.5px; font-weight: 600; line-height: 1.7; color: var(--color-text-900); white-space: pre-line; overflow-wrap: anywhere; }
.al-facts dd[dir="ltr"] { text-align: right; }
.al-jump { display: flex; flex-wrap: wrap; gap: 8px; }
.al-pager { padding: 14px 18px; border-top: 1px solid var(--color-border); }

@media (max-width: 1199.98px) { .al-kinds { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
@media (max-width: 899.98px) {
  .al-cols { display: none; }
  .al-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 20px; gap: 8px 12px; }
  .al-time { grid-area: 1 / 1; }
  .al-kind { grid-area: 1 / 2; }
  .al-arrow { grid-area: 1 / 3; }
  .al-who { grid-area: 2 / 1; }
  .al-target { grid-area: 2 / 2 / 3 / 4; }
  .al-sum { grid-column: 1 / -1; }
}
@media (max-width: 639.98px) {
  .al-kinds { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .al-kinds button { padding: 10px; }
  .al-filters .gr-select { flex: 1 1 calc(50% - 5px); max-width: none; }
  .al-dates { width: 100%; }
  .al-dates button { flex: 1 1 calc(33.33% - 6px); padding-inline: 6px; white-space: nowrap; }
  .al-dates label { flex: 1 1 calc(50% - 4px); }
  .al-dates input { min-width: 0; width: 100%; }
  .al-export, .al-export button { flex: 1; }
  .al-diff-row { grid-template-columns: 1fr 1fr; }
  .al-diff-row.is-head { display: none; }
  .al-diff-row > * { padding: 8px 12px; }
  .al-diff-row > b { grid-column: 1 / -1; padding-bottom: 4px; }
  .al-diff-row small { display: block; font-size: 11.5px; font-weight: 600; color: var(--color-text-600); }
}
</style>
