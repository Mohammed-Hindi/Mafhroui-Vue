<template>
  <div class="ed">
    <p v-if="info.cause" class="ed-cause"><b>السبب:</b> {{ info.cause }}</p>
    <ul v-if="lines.length" class="ed-lines">
      <li v-for="line in visibleLines" :key="line">{{ line }}</li>
      <li v-if="lines.length > visibleLines.length" class="ed-more">
        <button type="button" @click="expanded = true">عرض {{ lines.length - visibleLines.length }} سببًا آخر</button>
      </li>
    </ul>
    <p v-if="info.hint" class="ed-hint"><b>الحل:</b> {{ info.hint }}</p>
    <pre v-if="info.technical" class="ed-tech scrollbar-thin" dir="ltr">{{ info.technical }}</pre>
    <div class="ed-foot">
      <span v-if="info.ref">الرمز المرجعي: <bdi dir="ltr">{{ info.ref }}</bdi></span>
      <button type="button" @click="copy">{{ copied ? 'نُسخت' : 'نسخ التفاصيل' }}</button>
    </div>
  </div>
</template>

<script>
import { describeError, errorLines } from '@/utils/errorDetails'

export default {
  name: 'ErrorDetails',

  props: {
    info: { type: Object, required: true }
  },

  data() {
    return { copied: false, expanded: false }
  },

  computed: {
    lines() {
      return errorLines(this.info)
    },
    visibleLines() {
      return this.expanded ? this.lines : this.lines.slice(0, 5)
    }
  },

  methods: {
    async copy() {
      await navigator.clipboard?.writeText(describeError(this.info))
      this.copied = true
    }
  }
}
</script>

<style scoped>
.ed { display: flex; flex-direction: column; gap: 6px; font-size: 13px; line-height: 1.7; color: var(--color-text-700); }
.ed-cause b { color: var(--color-error); }
.ed-lines { display: flex; flex-direction: column; gap: 3px; padding-inline-start: 16px; list-style: disc; }
.ed-more { list-style: none; }
.ed-hint b { color: var(--ucas-green); }
.ed-tech { max-height: 110px; overflow: auto; padding: 8px 10px; border-radius: 4px; background: var(--color-bg); font-size: 11.5px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; text-align: left; }
.ed-foot, .ed-more { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; font-size: 12px; color: var(--color-text-600); }
.ed-foot button, .ed-more button { font-weight: 700; color: var(--ucas-blue); }
.ed-foot button:hover, .ed-more button:hover { text-decoration: underline; }
</style>
