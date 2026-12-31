<template>
  <BaseModal :model-value="modelValue" title="تصدير بصيغة الكلية" description="نفس أعمدة ملف الكلية وتنسيقه، ملف مستقل لكل تخصص." size="sm" @update:model-value="$emit('update:modelValue', $event)">
    <div class="sx">
      <label class="sx-row is-all"><input type="checkbox" :checked="allSelected" @change="toggleAll"> <b>كل التخصصات</b></label>
      <label v-for="s in specializations" :key="s.id" class="sx-row">
        <input v-model="selected" type="checkbox" :value="s.id"> <span>{{ s.name }}</span> <small>{{ DEGREE_LABELS[s.degree] }}</small>
      </label>
    </div>
    <template #footer>
      <BaseButton variant="ghost" @click="$emit('update:modelValue', false)">إلغاء</BaseButton>
      <BaseButton :icon="Download" :loading="exporting" :disabled="!selected.length" @click="run">تصدير</BaseButton>
    </template>
  </BaseModal>
</template>

<script>
import { mapActions, mapState } from 'pinia'
import { Download } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { useSyncStore } from '@/stores/sync.store'
import { useTeamsStore } from '@/stores/teams.store'
import { DEGREE_LABELS } from '@/stores/landing.store'

export default {
  name: 'SyncExportModal',

  components: { BaseButton, BaseModal },

  props: {
    modelValue: { type: Boolean, default: false },
    preselected: { type: Array, default: () => [] }
  },

  emits: ['update:modelValue'],

  data() {
    return { Download, DEGREE_LABELS, selected: [], exporting: false }
  },

  computed: {
    ...mapState(useTeamsStore, ['specializations']),

    allSelected() {
      return this.selected.length === this.specializations.length
    }
  },

  watch: {
    modelValue(open) {
      if (open) this.selected = this.preselected.length ? [...this.preselected] : this.specializations.map((s) => s.id)
    }
  },

  methods: {
    ...mapActions(useSyncStore, ['exportFiles']),

    toggleAll() {
      this.selected = this.allSelected ? [] : this.specializations.map((s) => s.id)
    },

    async run() {
      this.exporting = true
      try {
        const name = await this.exportFiles(this.allSelected ? null : this.selected)
        this.$toast?.success(`نُزّل الملف ${name}`)
        this.$emit('update:modelValue', false)
      } catch (err) {
        this.$toast?.error(err.normalized?.message)
      } finally {
        this.exporting = false
      }
    }
  }
}
</script>

<style scoped>
.sx { display: flex; flex-direction: column; }
.sx-row { display: flex; align-items: center; gap: 10px; padding: 10px 2px; border-bottom: 1px solid var(--color-border-soft); font-size: 14px; color: var(--color-text-900); cursor: pointer; }
.sx-row input { width: 17px; height: 17px; accent-color: var(--ucas-blue); }
.sx-row small { margin-inline-start: auto; font-size: 12.5px; color: var(--color-text-600); }
</style>
