<template>
  <div class="dash hd-page al-page">
    <section class="al-filters" aria-label="تصفية السجل">
      <div class="al-line">
        <label class="rv-search al-q">
          <Search :size="16" />
          <input v-model.trim="f.q" type="search" placeholder="اسم الطالب، المشروع، القيمة القديمة أو الجديدة، عنوان IP" @input="searchSoon" @keydown.enter="apply">
        </label>
        <button type="button" class="pbtn is-outline al-file" :disabled="!!exporting || !total" @click="download('log')"><FileText :size="15" /> {{ exporting === 'log' ? 'جارٍ التنزيل…' : 'تنزيل LOG' }}</button>
        <button type="button" class="pbtn is-outline al-file" :disabled="!!exporting || !total" @click="download('xlsx')"><FileSpreadsheet :size="15" /> {{ exporting === 'xlsx' ? 'جارٍ التنزيل…' : 'تنزيل Excel' }}</button>
      </div>
      <div class="al-selects">
        <select :value="f.kind" class="gr-select" aria-label="نوع التعديل" @change="setKind($event.target.value)">
          <option v-for="k in kindTabs" :key="k.value" :value="k.value">{{ k.label }} ({{ k.count.toLocaleString('en') }})</option>
        </select>
        <select v-model="f.action" class="gr-select" aria-label="الحركة" @change="apply">
          <option value="">كل التفاصيل</option>
          <option v-for="a in shownActions" :key="a.value" :value="a.value">{{ a.label }}</option>
        </select>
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
        <select v-model="f.entity" class="gr-select" aria-label="العنصر" @change="f.entity_id = ''; apply()">
          <option value="">كل العناصر</option>
          <option v-for="e in options.entities" :key="e.value" :value="e.value">{{ e.label }}</option>
        </select>
        <select :value="period" class="gr-select" aria-label="الفترة" @change="setPeriod($event.target.value)">
          <option value="">كل الأوقات</option>
          <option v-for="r in RANGES" :key="r.days" :value="String(r.days)">{{ r.label }}</option>
          <option value="custom">فترة محددة…</option>
        </select>
      </div>
      <div v-if="period === 'custom' || hasFilters" class="al-line al-extra">
        <template v-if="period === 'custom'">
          <label>من <input v-model="f.from" type="date" :max="f.to || undefined" @change="apply"></label>
          <label>إلى <input v-model="f.to" type="date" :min="f.from || undefined" @change="apply"></label>
        </template>
        <span v-if="hasFilters" class="al-found">{{ total.toLocaleString('en') }} حركة{{ pinned ? ` على: ${pinned}` : ' مطابقة' }}</span>
        <button v-if="hasFilters" type="button" class="gr-clear" @click="reset"><X :size="15" /> مسح الفلاتر</button>
      </div>
    </section>

    <section class="al-card" aria-label="سجل الحركات">
      <SkeletonLoader v-if="loading && !rows.length" variant="list" :rows="8" />
      <div v-else-if="error" class="al-error"><ErrorDetails :info="error" /></div>
      <EmptyState v-else-if="!rows.length" :icon="ScrollText" title="لا توجد حركات مطابقة" :description="hasFilters ? 'غيّر الفلاتر أو امسحها لعرض باقي الحركات.' : 'تظهر هنا كل حركة فور حدوثها.'" />
      <ol v-else :key="page" :class="['al-list', loading && 'is-busy']">
        <li class="al-row al-cols" aria-hidden="true">
          <span>الوقت</span><span>المستخدم</span><span>الحركة</span><span>العنصر</span><span>ما الذي تغيّر</span><span />
        </li>
        <li v-for="log in rows" :key="log.id" :class="['al-item', `is-${toneOf(log.kind)}`, open === log.id && 'is-open']">
          <button type="button" class="al-row" :aria-expanded="open === log.id" @click="open = open === log.id ? null : log.id">
            <span class="al-time"><b>{{ time(log.created_at) }}</b><small>{{ formatDate(log.created_at) }}</small></span>
            <span class="al-who" :title="log.actor.name"><b>{{ log.actor.name || 'غير مسجّل الدخول' }}</b><small>{{ log.actor.role || 'زائر' }}</small></span>
            <span class="al-kind" :title="log.kind_label"><b>{{ log.action_label || log.kind_label }}</b></span>
            <span class="al-target" :title="log.label"><b dir="auto">{{ log.label || (log.entity_id ? `رقم ${log.entity_id}` : log.entity_label) }}</b><small>{{ log.entity_label }}</small></span>
            <span :class="['al-sum', !summary(log) && 'is-none']" :title="summary(log)">{{ summary(log) || '—' }}</span>
            <ChevronDown :size="15" class="al-arrow" />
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
              <div><dt>نوع التعديل</dt><dd>{{ log.kind_label }}</dd></div>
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
      open: null, full: false, pinned: '', custom: false, loading: true, error: null, exporting: '', timer: null, request: 0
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
    period() {
      const range = RANGES.find((r) => this.f.from === dayKey(r.days) && this.f.to === dayKey(0))
      if (this.custom) return 'custom'
      return range ? String(range.days) : this.f.from || this.f.to ? 'custom' : ''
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

    setPeriod(value) {
      this.custom = value === 'custom'
      if (this.custom) return
      Object.assign(this.f, value === '' ? { from: '', to: '' } : { from: dayKey(Number(value)), to: dayKey(0) })
      this.apply()
    },

    focusOn(filters, name = '') {
      this.f = { ...EMPTY, ...filters }
      this.pinned = name
      this.custom = false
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
.al-page { display: flex; flex-direction: column; gap: 12px; }
.is-insert { --tone: var(--ucas-green); }
.is-update { --tone: var(--ucas-blue); }
.is-delete { --tone: var(--color-error); }

.al-filters { display: flex; flex-direction: column; gap: 10px; padding: 14px; border-radius: 4px; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); }
.al-line { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.al-q { flex: 1 1 320px; max-width: none; height: 42px; }
.al-file { height: 42px; }
.al-selects { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
.al-selects .gr-select { width: 100%; min-width: 0; max-width: none; }
.al-extra label { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: var(--color-text-600); }
.al-extra input { height: 38px; padding-inline: 10px; border: 1px solid var(--color-border); border-radius: 4px; font: inherit; color: var(--color-text-900); background: var(--color-surface); }
.al-found { font-size: 13px; font-weight: 700; color: var(--color-text-700); }

.al-card { overflow: hidden; border-radius: 4px; background: var(--color-surface); box-shadow: 0 0 0 1px var(--color-border); }
.al-error { padding: 18px; }

.al-list { transition: opacity .2s ease; }
.al-list.is-busy { opacity: .55; }
.al-row { display: grid; grid-template-columns: 150px minmax(0, 1.3fr) minmax(0, .9fr) minmax(0, 1.4fr) minmax(0, 1.7fr) 16px; gap: 16px; align-items: center; width: 100%; min-height: 36px; padding: 5px 16px; text-align: start; }
.al-cols { min-height: 38px; font-size: 13px; font-weight: 700; color: var(--color-text-600); background: var(--color-bg); border-bottom: 1px solid var(--color-border); }
.al-item { --tone: var(--color-text-700); }
.al-item.is-insert { --tone: var(--ucas-green); }
.al-item.is-update { --tone: var(--ucas-blue); }
.al-item.is-delete { --tone: var(--color-error); }
.al-item:nth-child(odd) { background: color-mix(in srgb, var(--color-bg) 62%, var(--color-surface)); }
.al-item > .al-row { transition: background-color .2s ease; }
.al-item > .al-row:hover, .al-item.is-open > .al-row { background: color-mix(in srgb, var(--ucas-blue) 9%, var(--color-surface)); }
.al-item > .al-row:focus-visible { outline: 2px solid var(--ucas-blue); outline-offset: -2px; }
.al-item > .al-row > span { display: flex; align-items: baseline; gap: 6px; min-width: 0; white-space: nowrap; }
.al-row b { flex: 0 1 auto; min-width: 0; overflow: hidden; font-size: 13px; font-weight: 600; text-overflow: ellipsis; color: var(--color-text-900); }
.al-row small { flex-shrink: 0; font-size: 12px; color: var(--color-text-600); }
.al-time b { flex-shrink: 0; min-width: 58px; font-variant-numeric: tabular-nums; }
.al-kind b { font-weight: 700; color: color-mix(in srgb, var(--tone) 82%, var(--color-text-900)); }
.al-item > .al-row > .al-sum { display: block; overflow: hidden; font-size: 13px; text-overflow: ellipsis; color: var(--color-text-700); }
.al-arrow { color: var(--color-text-400); transition: transform .25s ease; }
.is-open .al-arrow { transform: rotate(180deg); }

.al-more { display: flex; flex-direction: column; gap: 14px; padding: 14px 16px 16px; background: var(--color-bg); }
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
.al-pager { padding: 10px 16px; border-top: 1px solid var(--color-border); }

@media (max-width: 1199.98px) { .al-selects { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 899.98px) {
  .al-cols { display: none; }
  .al-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 20px; gap: 2px 12px; padding-block: 8px; }
  .al-time { grid-area: 1 / 1; }
  .al-kind { grid-area: 1 / 2; }
  .al-arrow { grid-area: 1 / 3; }
  .al-who { grid-area: 2 / 1; }
  .al-target { grid-area: 2 / 2 / 3 / 4; }
  .al-item > .al-row > .al-sum { grid-column: 1 / -1; }
  .al-item > .al-row > .al-sum.is-none { display: none; }
}
@media (max-width: 639.98px) {
  .al-selects { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .al-q { flex-basis: 100%; }
  .al-file { flex: 1; }
  .al-extra label { flex: 1 1 calc(50% - 5px); }
  .al-extra input { min-width: 0; width: 100%; }
  .al-diff-row { grid-template-columns: 1fr 1fr; }
  .al-diff-row.is-head { display: none; }
  .al-diff-row > * { padding: 8px 12px; }
  .al-diff-row > b { grid-column: 1 / -1; padding-bottom: 4px; }
  .al-diff-row small { display: block; font-size: 11.5px; font-weight: 600; color: var(--color-text-600); }
}
</style>
