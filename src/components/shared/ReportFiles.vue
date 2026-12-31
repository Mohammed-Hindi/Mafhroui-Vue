<template>
  <ul class="rf">
    <li v-for="file in files" :key="file.key">
      <component :is="file.icon" :size="20" />
      <span><b>{{ file.name }}</b><small dir="auto">{{ file.meta }}</small></span>
      <button v-if="file.ok" type="button" class="pbtn is-outline is-sm" :disabled="busy === file.key" @click="open(file)">{{ busy === file.key ? 'جارٍ التنزيل…' : file.action }}</button>
    </li>
  </ul>
  <FileViewer :file="viewing" @close="viewing = null" />
</template>

<script>
import { FileArchive, FileText, PlayCircle } from 'lucide-vue-next'
import FileViewer from '@/components/shared/FileViewer.vue'
import { fetchFile, saveFile } from '@/services/files'
import { formatDate, formatFileSize } from '@/utils/formatters'

export default {
  name: 'ReportFiles',

  components: { FileViewer },

  props: {
    report: { type: Object, default: null }
  },

  data() {
    return { viewing: null, busy: '' }
  },

  computed: {
    files() {
      const r = this.report
      return [
        { key: 'pdf', kind: 'pdf', tag: 'تقرير', icon: FileText, name: 'التقرير النهائي', action: 'عرض', ok: !!r, reportId: r?.id, meta: r ? `PDF، رُفع ${formatDate(r.created_at)}` : 'لم يُرفع بعد' },
        { key: 'video', kind: 'video', tag: 'فيديو', icon: PlayCircle, name: 'فيديو العرض', action: 'مشاهدة', ok: !!r?.video_url, url: r?.video_url, meta: r?.video_url || 'لم يُضف رابط الفيديو' },
        { key: 'source', icon: FileArchive, name: 'ملفات الكود المصدري', action: 'تنزيل', ok: !!r?.source_name, meta: r?.source_name ? `${r.source_name}، ${formatFileSize(r.source_size)}` : 'لم يرفعها الطلاب' }
      ]
    }
  },

  methods: {
    async open(file) {
      if (file.key !== 'source') {
        this.viewing = file
        return
      }
      this.busy = file.key
      try {
        saveFile(await fetchFile('source', this.report), this.report.source_name)
      } catch (err) {
        this.$toast?.error(err.normalized?.message)
      } finally {
        this.busy = ''
      }
    }
  }
}
</script>

<style scoped>
.rf { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 8px; }
.rf li { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 4px; background: var(--color-surface); box-shadow: inset 0 0 0 1px var(--color-border); }
.rf li > svg { flex: none; color: var(--ucas-blue); }
.rf span { flex: 1; min-width: 0; }
.rf b { display: block; font-size: 14px; font-weight: 700; color: var(--color-text-900); }
.rf small { display: block; overflow: hidden; font-size: 12.5px; color: var(--color-text-600); text-overflow: ellipsis; white-space: nowrap; }
</style>
