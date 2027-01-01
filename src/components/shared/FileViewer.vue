<template>
  <BaseModal :model-value="!!file" :title="file?.name || ''" size="xl" @update:model-value="!$event && $emit('close')">
    <div v-if="file" :class="['fv', `is-${file.kind}`]">
      <div class="fv-bar">
        <span class="fv-tag">{{ file.tag }}</span>
        <span class="fv-meta">{{ file.meta }}</span>
      </div>

      <p v-if="loading" class="pt-muted tk-loading">جارٍ تجهيز المعاينة…</p>

      <iframe v-else-if="pdfUrl" :src="pdfUrl" class="fv-frame" :title="file.name" />

      <div v-else-if="youtubeId" class="fv-video">
        <iframe :src="`https://www.youtube.com/embed/${youtubeId}`" :title="file.name" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen />
      </div>

      <div v-else class="fv-empty">
        <component :is="file.icon" :size="64" class="fv-empty-icon" />
        <b>{{ file.name }}</b>
        <span>{{ reason || 'لا يمكن عرض هذا الرابط داخل الصفحة. افتحه في نافذة جديدة.' }}</span>
      </div>
    </div>

    <template #footer>
      <button v-if="pdfUrl || file?.url" type="button" class="pbtn is-outline" @click="openNew"><ExternalLink :size="15" /> فتح في نافذة جديدة</button>
      <button type="button" class="pbtn is-outline" @click="$emit('close')">إغلاق</button>
    </template>
  </BaseModal>
</template>

<script>
import { ExternalLink } from 'lucide-vue-next'
import BaseModal from '@/components/ui/BaseModal.vue'
import api from '@/services/api'
import { safeUrl } from '@/utils/safeUrl'

export default {
  name: 'FileViewer',

  components: { BaseModal, ExternalLink },

  props: {
    file: { type: Object, default: null }
  },

  emits: ['close'],

  data() {
    return { pdfUrl: '', loading: false, reason: '' }
  },

  computed: {
    youtubeId() {
      const m = String(this.file?.url || '').match(/(?:youtu\.be\/|v=)([\w-]{11})/)
      return m ? m[1] : ''
    }
  },

  watch: {
    file: {
      immediate: true,
      handler(f) {
        this.dropPdf()
        this.reason = ''
        if (f?.reportId) this.loadPdf(f.reportId)
      }
    }
  },

  beforeUnmount() {
    this.dropPdf()
  },

  methods: {
    dropPdf() {
      if (this.pdfUrl) URL.revokeObjectURL(this.pdfUrl)
      this.pdfUrl = ''
    },

    async loadPdf(id) {
      this.loading = true
      try {
        const { data } = await api.get(`/final-reports/${id}/download`, { responseType: 'blob', timeout: 120000 })
        if (this.file?.reportId === id) this.pdfUrl = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }))
      } catch (err) {
        this.reason = err.normalized?.message || 'انقطع الاتصال بالخادم قبل وصول الملف. تحقّق من الإنترنت ثم أعد المحاولة.'
      } finally {
        this.loading = false
      }
    },

    openNew() {
      const url = this.pdfUrl || safeUrl(this.file.url)
      if (url) window.open(url, '_blank', 'noopener')
    }
  }
}
</script>
