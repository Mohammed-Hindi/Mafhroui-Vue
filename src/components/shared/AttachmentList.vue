<template>
  <div v-if="files.length" @click.stop>
    <ul :class="['at-list', compact && 'is-compact']">
      <li v-for="f in files" :key="f.id">
        <button type="button" class="at-main" :title="previewKind(f.name) ? `عرض ${f.name}` : `تنزيل ${f.name}`" @click="open(f)">
          <span :class="['at-ext', `is-${tone(f.name)}`]">{{ fileExtension(f.name) || 'ملف' }}</span>
          <span class="at-text">
            <bdi class="at-name">{{ f.name }}</bdi>
            <small v-if="!compact">{{ details(f) }}</small>
          </span>
        </button>
        <button type="button" class="at-act" :disabled="busy === f.id" :aria-label="`تنزيل ${f.name}`" title="تنزيل" @click="download(f)"><Download :size="16" /></button>
      </li>
    </ul>

    <BaseModal :model-value="!!current" :title="current?.name || ''" size="xl" :layer="2" @update:model-value="close">
      <SkeletonLoader v-if="!url && !error" variant="cards" :rows="2" />
      <ErrorDetails v-else-if="error" :info="error" />
      <img v-else-if="previewKind(current.name) === 'image'" :src="url" :alt="current.name" class="at-image">
      <iframe v-else :src="url" :title="current.name" class="at-frame" />
      <template #footer>
        <BaseButton variant="ghost" @click="close">إغلاق</BaseButton>
        <BaseButton :icon="Download" :disabled="!blob" @click="save">تنزيل</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<script>
import { Download } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import ErrorDetails from '@/components/ui/ErrorDetails.vue'
import { fetchFile, fileExtension, previewKind, saveFile } from '@/services/files'
import { formatDate, formatFileSize } from '@/utils/formatters'

const TONES = { pdf: 'pdf', doc: 'doc', docx: 'doc', xls: 'xls', xlsx: 'xls', ppt: 'ppt', pptx: 'ppt', png: 'img', jpg: 'img', jpeg: 'img' }

export default {
  name: 'AttachmentList',

  components: { BaseButton, BaseModal, Download, ErrorDetails },

  props: {
    files: { type: Array, default: () => [] },
    source: { type: String, default: 'task' },
    compact: { type: Boolean, default: false }
  },

  data() {
    return { Download, current: null, blob: null, url: '', error: null, busy: null }
  },

  beforeUnmount() {
    this.close()
  },

  methods: {
    fileExtension,
    previewKind,

    tone: (name) => TONES[fileExtension(name)] || 'zip',

    details(f) {
      return [f.size && formatFileSize(f.size), f.uploaded_by?.name, f.created_at && formatDate(f.created_at)].filter(Boolean).join(' · ')
    },

    async open(f) {
      if (!previewKind(f.name)) return this.download(f)
      this.close()
      this.current = f
      try {
        const blob = await fetchFile(this.source, f)
        if (this.current !== f) return
        this.blob = blob
        this.url = URL.createObjectURL(blob)
      } catch (err) {
        this.error = { ...err.normalized, cause: err.normalized?.message }
      }
    },

    async download(f) {
      this.busy = f.id
      try {
        saveFile(await fetchFile(this.source, f), f.name)
      } catch (err) {
        this.$toast?.error(err.normalized?.message)
      } finally {
        this.busy = null
      }
    },

    save() {
      saveFile(this.blob, this.current.name)
    },

    close() {
      if (this.url) URL.revokeObjectURL(this.url)
      Object.assign(this, { current: null, blob: null, url: '', error: null })
    }
  }
}
</script>

<style scoped>
.at-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); gap: 8px; margin: 0; padding: 0; list-style: none; }
.at-list.is-compact { grid-template-columns: minmax(0, 1fr); gap: 5px; }
.at-list li { display: flex; align-items: stretch; min-width: 0; border-radius: 4px; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); transition: box-shadow .2s ease; }
.at-list li:hover { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ucas-blue) 38%, transparent); }
.at-main { display: flex; flex: 1; align-items: center; gap: 10px; min-width: 0; padding: 8px 10px; text-align: start; }
.is-compact .at-main { padding: 5px 8px; gap: 8px; }
.at-ext { display: grid; flex: none; place-items: center; min-width: 38px; height: 28px; padding-inline: 5px; border-radius: 4px; font-size: 11px; font-weight: 800; text-transform: uppercase; color: var(--color-text-700); background: var(--color-bg); }
.is-compact .at-ext { min-width: 34px; height: 22px; font-size: 10px; }
.at-ext.is-pdf, .at-ext.is-ppt { color: var(--color-error); background: var(--color-error-bg); }
.at-ext.is-doc, .at-ext.is-img { color: var(--ucas-blue); background: color-mix(in srgb, var(--ucas-blue) 10%, var(--color-surface)); }
.at-ext.is-xls { color: var(--color-success); background: var(--color-success-bg); }
.at-text { display: flex; flex-direction: column; min-width: 0; }
.at-name { overflow: hidden; font-size: 13.5px; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; color: var(--color-text-900); }
.is-compact .at-name { font-size: 12.5px; }
.at-main:hover .at-name { color: var(--ucas-blue); text-decoration: underline; }
.at-text small { overflow: hidden; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; color: var(--color-text-600); }
.at-act { display: grid; flex: none; place-items: center; width: 40px; border-inline-start: 1px solid var(--color-border-soft); color: var(--color-text-600); transition: color .2s ease, background-color .2s ease; }
.is-compact .at-act { width: 32px; }
.at-act:hover { color: var(--ucas-blue); background: color-mix(in srgb, var(--ucas-blue) 6%, transparent); }
.at-act:disabled { opacity: .45; }
.at-image { display: block; max-width: 100%; max-height: 72vh; margin-inline: auto; border-radius: 4px; }
.at-frame { display: block; width: 100%; height: 72vh; border: 0; border-radius: 4px; background: var(--color-bg); }
</style>
