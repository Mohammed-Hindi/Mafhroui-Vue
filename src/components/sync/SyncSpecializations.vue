<template>
  <section :class="['sy-card', pending.length && 'is-attention']">
    <header class="sy-head">
      <div>
        <h3>ربط التخصصات</h3>
        <p v-if="pending.length">{{ pending.length === 1 ? 'تخصص واحد اسمه' : `${pending.length} تخصصات أسماؤها` }} في الملف مختلف عن المنصة. اختر المقابل مرة واحدة، والمزامنات القادمة تتعرف عليه برمزه.</p>
        <p v-else>كل تخصصات الملفات مربوطة بتخصصات المنصة.</p>
      </div>
    </header>

    <ul class="sy-specs">
      <li v-for="s in plan.specializations" :key="s.key" :class="needsLink(s) && 'is-pending'">
        <div class="sy-spec-name">
          <b>{{ s.name }}</b>
          <small>{{ DEGREE_LABELS[s.degree] || 'الدرجة غير محددة' }}<template v-if="s.code"> · رمز {{ s.code }}</template> · {{ s.students }} طالب</small>
        </div>
        <ArrowLeft :size="16" class="sy-arrow" aria-hidden="true" />
        <div v-if="needsLink(s) || editing[s.key]" class="sy-spec-link">
          <BaseSelect :model-value="choice[s.key]" :aria-label="`التخصص المقابل لـ ${s.name}`" placeholder="اختر التخصص في المنصة" :options="options" @update:model-value="choice = { ...choice, [s.key]: $event }" />
          <BaseSelect v-if="choice[s.key] === 'new'" :model-value="departments[s.key]" aria-label="القسم" placeholder="اختر القسم" :options="departmentOptions" @update:model-value="departments = { ...departments, [s.key]: $event }" />
          <BaseButton :icon="Link2" :loading="loading" :disabled="!choice[s.key] || (choice[s.key] === 'new' && !departments[s.key])" @click="link(s)">ربط</BaseButton>
        </div>
        <div v-else class="sy-spec-done">
          <Check :size="16" />
          <b>{{ s.status === 'new' ? 'سيُنشأ تخصص جديد' : nameOf(s) }}</b>
          <button type="button" @click="edit(s)">تغيير</button>
        </div>
      </li>
    </ul>
  </section>
</template>

<script>
import { mapState } from 'pinia'
import { ArrowLeft, Check, Link2 } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useTeamsStore } from '@/stores/teams.store'
import { DEGREE_LABELS } from '@/stores/landing.store'

export default {
  name: 'SyncSpecializations',

  components: { ArrowLeft, BaseButton, BaseSelect, Check },

  props: {
    plan: { type: Object, required: true },
    loading: { type: Boolean, default: false }
  },

  emits: ['link'],

  data() {
    return {
      Link2, DEGREE_LABELS,
      choice: Object.fromEntries(this.plan.specializations.map((s) => [s.key, s.specialization_id || s.suggestion_id || ''])),
      departments: {},
      editing: {}
    }
  },

  computed: {
    ...mapState(useTeamsStore, { specializations: 'specializations', allDepartments: 'departments' }),
    ...mapState(useAuthStore, ['userRole']),

    pending() {
      return this.plan.specializations.filter(this.needsLink)
    },

    options() {
      const list = this.specializations.map((s) => ({ value: s.id, label: `${s.name} — ${DEGREE_LABELS[s.degree] || ''}` }))
      return this.userRole === 'super_admin' ? [...list, { value: 'new', label: 'إنشاء تخصص جديد بهذا الاسم' }] : list
    },

    departmentOptions() {
      return this.allDepartments.map((d) => ({ value: d.id, label: d.name }))
    }
  },

  methods: {
    needsLink(s) {
      return ['suggested', 'unknown'].includes(s.status)
    },

    nameOf({ specialization_id: id, name }) {
      return this.specializations.find((s) => s.id === id)?.name || `${name} (خارج صلاحيتك)`
    },

    edit(s) {
      this.choice = { ...this.choice, [s.key]: s.status === 'new' ? 'new' : s.specialization_id }
      this.editing = { ...this.editing, [s.key]: true }
    },

    link(s) {
      this.editing = { ...this.editing, [s.key]: false }
      this.$emit('link', { key: s.key, value: this.choice[s.key], department: this.departments[s.key] || null })
    }
  }
}
</script>
