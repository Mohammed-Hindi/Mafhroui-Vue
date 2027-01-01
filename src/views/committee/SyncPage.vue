<template>
  <div class="sy">
    <section class="sy-card">
      <header class="sy-head">
        <div>
          <h3>رفع ملفات الكلية</h3>
          <p>ارفع ملف كل تخصص كما صدر من نظام الكلية، كلها معًا. تُدمج وتُزامَن الطلاب والشعب والمجموعات والمشرفين دفعة واحدة، ولا يتغير شيء قبل أن تراجع الفروق وتعتمدها.</p>
        </div>
        <BaseButton variant="outline" :icon="Download" @click="exportOpen = true">تصدير بنفس صيغة الكلية</BaseButton>
      </header>
      <FileDropzone v-model="files" multiple :max="20" :max-mb="10" accept=".xlsx,.xls" hint="ملفات Excel بصيغة xlsx أو xls، حتى 20 ملفًا و10MB لكل ملف" />
      <ErrorDetails v-if="fileError" :info="fileError" class="sy-error" />
      <footer class="sy-actions">
        <BaseButton :icon="ScanSearch" :loading="previewing" :disabled="!files.length" @click="runPreview">{{ plan ? 'إعادة قراءة الملفات' : 'معاينة الفروق' }}</BaseButton>
        <BaseButton v-if="plan" variant="ghost" @click="reset">إلغاء</BaseButton>
      </footer>
    </section>

    <template v-if="plan">
      <SyncSpecializations :key="plan.token" :plan="plan" :loading="planning" @link="link" />

      <section v-if="plan.errors.length" class="sy-card is-error" role="alert">
        <header class="sy-head">
          <div><h3>{{ plan.errors.length === 1 ? 'خطأ يمنع المزامنة' : `أخطاء تمنع المزامنة: ${plan.errors.length}` }}</h3><p>صحّحها في الملف وأعد رفعه، أو تجاوزها وزامن الباقي.</p></div>
          <label class="sy-switch"><input type="checkbox" :checked="options.skip_invalid" @change="setOption('skip_invalid', $event.target.checked)"><i /> <span>تجاوز الأخطاء ومزامنة الباقي</span></label>
        </header>
        <ul class="sy-issues scrollbar-thin">
          <li v-for="e in plan.errors" :key="`${e.file}-${e.row}-${e.name}`"><b>{{ e.file }}<template v-if="e.row"> — صف {{ e.row }}</template></b> {{ e.name || e.number }}: {{ e.reasons.join(' ') }}</li>
        </ul>
      </section>

      <section v-if="plan.warnings.length" class="sy-card is-warning">
        <header class="sy-head"><div><h3>{{ plan.warnings.length === 1 ? 'تنبيه' : `${plan.warnings.length} تنبيهات` }}</h3><p>لا تمنع المزامنة، لكن راجعها.</p></div></header>
        <ul class="sy-issues scrollbar-thin"><li v-for="w in plan.warnings" :key="w">{{ w }}</li></ul>
      </section>

      <section class="sy-card">
        <label :class="['sy-switch is-wide', options.remove_missing && 'is-on']">
          <input type="checkbox" :checked="options.remove_missing" :disabled="planning" @change="setOption('remove_missing', $event.target.checked)"><i />
          <span>
            <b>إزالة المجموعات والطلاب غير الموجودين في الملفات</b>
            <small>{{ missingText }}</small>
          </span>
        </label>
      </section>

      <SyncTable :plan="plan" :class="planning && 'is-busy'" />

      <footer class="sy-bar">
        <p>{{ barText }}</p>
        <BaseButton :icon="Check" :disabled="!plan.can_confirm || planning" @click="confirmOpen = true">اعتماد المزامنة</BaseButton>
      </footer>
    </template>

    <SyncHistory :items="history" @revert="toRevert = $event" />

    <BaseModal v-model="confirmOpen" title="اعتماد المزامنة" size="sm">
      <ul class="sy-confirm">
        <li v-for="line in confirmLines" :key="line.text" :class="line.danger && 'is-danger'">{{ line.text }}</li>
      </ul>
      <template #footer>
        <BaseButton variant="ghost" @click="confirmOpen = false">رجوع</BaseButton>
        <BaseButton :icon="Check" :loading="saving" @click="apply">اعتماد</BaseButton>
      </template>
    </BaseModal>

    <BaseModal :model-value="!!toRevert" title="التراجع عن المزامنة" size="sm" @update:model-value="toRevert = null">
      <p class="sy-text">تعود بيانات الطلاب والمجموعات والمشرفين كما كانت قبل مزامنة «{{ toRevert?.files.join('، ') }}». ما عدّله أحد يدويًا بعدها يبقى كما عدّله، والحسابات التي بدأ أصحابها العمل عليها تُؤرشف ولا تُحذف.</p>
      <template #footer>
        <BaseButton variant="ghost" @click="toRevert = null">إلغاء</BaseButton>
        <BaseButton variant="danger" :icon="Undo2" :loading="saving" @click="undo">تراجع</BaseButton>
      </template>
    </BaseModal>

    <SyncExportModal v-model="exportOpen" />
  </div>
</template>

<script>
import { reportFailure } from '@/utils/reportFailure'
import { mapActions, mapState } from 'pinia'
import { Check, Download, ScanSearch, Undo2 } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import ErrorDetails from '@/components/ui/ErrorDetails.vue'
import FileDropzone from '@/components/shared/FileDropzone.vue'
import SyncExportModal from '@/components/sync/SyncExportModal.vue'
import SyncHistory from '@/components/sync/SyncHistory.vue'
import SyncSpecializations from '@/components/sync/SyncSpecializations.vue'
import SyncTable from '@/components/sync/SyncTable.vue'
import { useSyncStore } from '@/stores/sync.store'
import { useTeamsStore } from '@/stores/teams.store'

const emptyOptions = () => ({ mapping: {}, departments: {}, remove_missing: false, skip_invalid: false })

export default {
  name: 'SyncPage',

  components: { BaseButton, BaseModal, ErrorDetails, FileDropzone, SyncExportModal, SyncHistory, SyncSpecializations, SyncTable },

  data() {
    return {
      Check, Download, ScanSearch, Undo2,
      files: [],
      plan: null,
      fileError: null,
      options: emptyOptions(),
      previewing: false,
      planning: false,
      saving: false,
      confirmOpen: false,
      exportOpen: false,
      toRevert: null
    }
  },

  computed: {
    ...mapState(useSyncStore, ['history']),

    missingText() {
      const { students, teams } = this.plan.summary
      if (!students.removed && !teams.removed) return 'كل ما في تخصصات هذه الملفات موجود فيها، لا يوجد ما يُزال.'
      const found = `في تخصصات هذه الملفات ${teams.removed} مجموعة و${students.removed} طالب غير موجودين فيها.`
      return this.options.remove_missing ? `${found} ستُزال عند الاعتماد، والتخصصات الأخرى لا تتأثر.` : `${found} ستبقى كما هي ما دام المفتاح مغلقًا.`
    },

    barText() {
      if (this.plan.specializations.some((s) => ['suggested', 'unknown'].includes(s.status))) return 'اربط التخصصات أولًا لتتمكن من الاعتماد.'
      if (this.plan.errors.length && !this.options.skip_invalid) return 'صحّح الأخطاء أو فعّل تجاوزها لتتمكن من الاعتماد.'
      const { students, files } = this.plan.summary
      const total = students.added + students.updated + students.restored + students.unchanged
      return `${total} طالب من ${files} ${files === 1 ? 'ملف' : 'ملفات'} جاهزون للمزامنة.`
    },

    confirmLines() {
      if (!this.plan) return []
      const { students, teams, supervisors } = this.plan.summary
      const remove = this.options.remove_missing
      return [
        [students.added, 'طالب جديد يُنشأ حسابه'], [students.updated, 'طالب تُحدَّث بياناته'], [students.restored, 'طالب مؤرشف يعود حسابه'],
        [teams.added, 'مجموعة جديدة'], [teams.updated, 'مجموعة يتغير أعضاؤها أو مشرفها'],
        [supervisors.added, 'مشرف جديد يُنشأ حسابه'], [supervisors.updated + supervisors.restored, 'مشرف تُحدَّث بياناته'],
        [remove && teams.removed, 'مجموعة تُزال', true], [remove && students.removed, 'طالب يُزال', true]
      ].filter(([n]) => n).map(([n, text, danger]) => ({ text: `${n} ${text}`, danger }))
        .concat(this.plan.errors.length ? { text: `الأخطاء المتجاوَزة: ${this.plan.errors.length}، ولن تُزامَن`, danger: true } : [])
    }
  },

  async created() {
    useTeamsStore().fetchOrgCatalog().catch((err) => this.$toast?.error(err.normalized?.message))
    this.fetchHistory().catch((err) => this.$toast?.error(err.normalized?.message))
  },

  methods: {
    ...mapActions(useSyncStore, ['fetchHistory', 'preview', 'confirm', 'revert']),
    ...mapActions(useSyncStore, { replan: 'plan' }),

    reset() {
      this.plan = null
      this.files = []
      this.fileError = null
      this.options = emptyOptions()
    },

    async runPreview() {
      this.previewing = true
      this.fileError = null
      this.plan = null
      this.options = emptyOptions()
      try {
        this.plan = await this.preview(this.files)
      } catch (err) {
        this.fileError = { ...err.normalized, cause: err.normalized.message }
      } finally {
        this.previewing = false
      }
    },

    async refresh(options) {
      this.planning = true
      try {
        this.plan = await this.replan(this.plan.token, options)
        this.options = options
      } catch (err) {
        this.$toast?.error(err.normalized?.message)
        if (err.normalized?.status === 410) this.plan = null
      } finally {
        this.planning = false
      }
    },

    setOption(key, value) {
      this.refresh({ ...this.options, [key]: value })
    },

    link({ key, value, department }) {
      this.refresh({ ...this.options, mapping: { ...this.options.mapping, [key]: value }, departments: { ...this.options.departments, [key]: department } })
    },

    async apply() {
      this.saving = true
      try {
        await this.confirm(this.plan.token, this.options, this.plan.fingerprint)
        this.$toast?.success('تمت المزامنة')
        this.reset()
        useTeamsStore().fetchOrgCatalog().catch(reportFailure('تعذّر تحميل الأقسام والتخصصات'))
      } catch (err) {
        this.$toast?.error(err.normalized?.message)
        if (err.normalized?.status === 409) await this.refresh(this.options)
      } finally {
        this.saving = false
        this.confirmOpen = false
      }
    },

    async undo() {
      this.saving = true
      try {
        const { kept } = await this.revert(this.toRevert.id)
        this.$toast?.success(kept ? `تم التراجع، وبقي ${kept} سجل لأن أحدًا عدّله أو استخدمه بعد المزامنة` : 'تم التراجع وعادت البيانات كما كانت')
        this.toRevert = null
      } catch (err) {
        this.$toast?.error(err.normalized?.message)
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style>
.sy { display: flex; flex-direction: column; gap: 16px; }
.sy-card { padding: 18px 20px; border-radius: 4px; background: var(--color-surface); box-shadow: 0 0 0 1px var(--color-border); transition: opacity .2s ease; }
.sy-card.is-attention, .sy-card.is-warning { box-shadow: inset -4px 0 0 var(--color-warning-text), 0 0 0 1px var(--color-border); }
.sy-card.is-error { box-shadow: inset -4px 0 0 var(--color-error), 0 0 0 1px var(--color-border); }
.sy-card.is-busy { opacity: .55; pointer-events: none; }
.sy-head { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; }
.sy-head > div { flex: 1 1 320px; }
.sy-head h3 { font-size: 16px; font-weight: 800; color: var(--color-text-900); }
.sy-head p { margin-top: 4px; max-width: 76ch; font-size: 13.5px; line-height: 1.8; color: var(--color-text-600); }
.sy-actions { display: flex; gap: 10px; margin-top: 14px; }
.sy-error { margin-top: 12px; padding: 12px 14px; border-radius: 4px; background: var(--color-error-bg); }
.sy-text { font-size: 14px; line-height: 1.9; color: var(--color-text-700); }

.sy-issues { display: flex; flex-direction: column; max-height: 220px; overflow-y: auto; font-size: 13.5px; line-height: 1.8; color: var(--color-text-700); }
.sy-issues li { padding: 7px 0; border-top: 1px solid var(--color-border-soft); }
.sy-issues b { color: var(--color-text-900); }

.sy-specs { display: flex; flex-direction: column; }
.sy-specs li { display: grid; grid-template-columns: minmax(0, 1fr) 20px minmax(0, 1.4fr); align-items: center; gap: 14px; padding: 12px 0; border-top: 1px solid var(--color-border-soft); }
.sy-spec-name b { display: block; font-size: 14px; color: var(--color-text-900); }
.sy-spec-name small { font-size: 12.5px; color: var(--color-text-600); }
.sy-arrow { color: var(--color-text-400); }
.sy-spec-link { display: flex; flex-wrap: wrap; gap: 10px; }
.sy-spec-link > :first-child { flex: 1 1 240px; }
.sy-spec-done { display: flex; align-items: center; gap: 8px; font-size: 14px; color: var(--color-text-900); }
.sy-spec-done svg { color: var(--ucas-green); }
.sy-spec-done button { font-size: 12.5px; font-weight: 700; color: var(--ucas-blue); }
.sy-spec-done button:hover { text-decoration: underline; }

.sy-switch { position: relative; display: inline-flex; align-items: center; gap: 10px; cursor: pointer; font-size: 13.5px; font-weight: 700; color: var(--color-text-900); }
.sy-switch.is-wide { display: flex; }
.sy-switch input { position: absolute; opacity: 0; }
.sy-switch i { position: relative; flex: none; width: 42px; height: 24px; border-radius: 4px; background: var(--color-text-400); transition: background-color .2s ease; }
.sy-switch i::after { content: ""; position: absolute; top: 3px; inset-inline-start: 3px; width: 18px; height: 18px; border-radius: 4px; background: var(--color-surface); transition: transform .2s ease; }
.sy-switch input:checked + i { background: var(--ucas-blue); }
.sy-switch input:checked + i::after { transform: translateX(-18px); }
.sy-switch input:focus-visible + i { outline: 2px solid var(--ucas-blue); outline-offset: 2px; }
.sy-switch small { display: block; margin-top: 2px; font-size: 13px; font-weight: 400; line-height: 1.7; color: var(--color-text-600); }

.sy-tabs { display: inline-flex; gap: 3px; padding: 3px; border-radius: 4px; background: var(--color-bg); }
.sy-tabs button { height: 36px; padding-inline: 16px; border-radius: 4px; font-size: 13.5px; font-weight: 700; color: var(--color-text-600); transition: background-color .2s ease, color .2s ease; }
.sy-tabs button.is-active { background: var(--ucas-blue); color: var(--color-surface); }
.sy-tabs span, .sy-states b { font-variant-numeric: tabular-nums; }
.sy-search { display: flex; align-items: center; gap: 8px; flex: 0 1 300px; height: 40px; padding-inline: 12px; border-radius: 4px; background: var(--color-bg); color: var(--color-text-400); box-shadow: inset 0 0 0 1px var(--color-border); }
.sy-search input { flex: 1; min-width: 0; background: transparent; outline: 0; font-size: 14px; color: var(--color-text-900); }
.sy-states { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.sy-states button { padding: 6px 12px; border-radius: 4px; font-size: 13px; color: var(--color-text-600); box-shadow: inset 0 0 0 1px var(--color-border); transition: background-color .2s ease, color .2s ease; }
.sy-states button.is-active { background: color-mix(in srgb, var(--ucas-blue) 9%, var(--color-surface)); color: var(--ucas-blue); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ucas-blue) 38%, transparent); }

.sy-wrap { overflow-x: auto; }
.sy-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
:root[data-brand="ucas"] .sy-table thead tr { background: var(--color-bg); }
:root[data-brand="ucas"] .sy-table thead th { padding: 10px 12px; text-align: start; white-space: nowrap; font-size: 13px; font-weight: 700; color: var(--color-text-600); }
.ucas-portal .sy-table tbody tr { animation: none; }
.sy-table td { padding: 10px 12px; vertical-align: top; border-bottom: 1px solid var(--color-border-soft); color: var(--color-text-700); }
.sy-num { white-space: nowrap; font-variant-numeric: tabular-nums; }
.sy-strong { font-weight: 700; color: var(--color-text-900) !important; }
.sy-muted { color: var(--color-text-600); }
.sy-old { display: block; font-size: 12px; color: var(--color-text-600); }
.sy-members, .sy-changes { display: flex; flex-direction: column; gap: 3px; line-height: 1.6; }
.sy-members .is-join { font-weight: 700; color: var(--color-success); }
.sy-members .is-join::before { content: "+ "; }
.sy-members .is-leave { color: var(--color-error); }
.sy-members .is-leave::before { content: "− "; }
.sy-changes s { color: var(--color-text-400); }
.sy-pill { display: inline-block; padding: 3px 10px; border-radius: 4px; white-space: nowrap; font-size: 12px; font-weight: 700; color: var(--color-text-600); background: var(--color-bg); }
.sy-pill.is-added, .sy-pill.is-restored { color: var(--color-success); background: var(--color-success-bg); }
.sy-pill.is-updated { color: var(--color-warning-text); background: var(--color-warning-bg); }
.sy-pill.is-removed { color: var(--color-error); background: var(--color-error-bg); }

.sy-bar { position: sticky; bottom: 0; z-index: 5; padding-inline-end: 84px !important; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 14px 20px; border-radius: 4px; background: var(--color-surface); box-shadow: 0 0 0 1px var(--color-border), 0 -6px 16px color-mix(in srgb, var(--color-text-900) 6%, transparent); }
.sy-bar p { font-size: 14px; font-weight: 700; color: var(--color-text-900); }
.sy-confirm { display: flex; flex-direction: column; gap: 8px; font-size: 14px; color: var(--color-text-900); }
.sy-confirm .is-danger { font-weight: 700; color: var(--color-error); }

.sy-history li { display: flex; align-items: center; flex-wrap: wrap; gap: 14px; padding: 12px 0; border-top: 1px solid var(--color-border-soft); }
.sy-history li.is-reverted .sy-history-main b { text-decoration: line-through; color: var(--color-text-600); }
.sy-history-main { flex: 1 1 280px; min-width: 0; }
.sy-history-main b { display: block; font-size: 14px; color: var(--color-text-900); }
.sy-history-main small, .sy-history-sum { font-size: 13px; color: var(--color-text-600); }

@media (max-width: 767.98px) {
  .sy-specs li { grid-template-columns: 1fr; gap: 8px; }
  .sy-arrow { display: none; }
  .sy-tabs { width: 100%; }
  .sy-tabs button { flex: 1; padding-inline: 6px; }
  .sy-search { flex-basis: 100%; }
}
</style>
