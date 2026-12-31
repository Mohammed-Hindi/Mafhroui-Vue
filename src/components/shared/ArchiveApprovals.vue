<template>
  <section class="aa">
    <h4 class="aa-title">موافقات لجنة المناقشة <small v-if="item.approvals.length">{{ approved }} من {{ item.approvals.length }}</small></h4>

    <p v-if="!item.approvals.length" class="aa-empty">{{ item.discussion ? 'موعد المناقشة منشور بلا أسماء مناقشين.' : 'لم يُنشر موعد مناقشة لهذا المشروع.' }}</p>
    <ul v-else class="aa-list">
      <li v-for="a in item.approvals" :key="a.examiner" :class="`is-${a.decision || 'waiting'}`">
        <div class="aa-who">
          <b>{{ a.examiner }}</b>
          <span>{{ statusOf(a) }}</span>
          <p v-if="a.note">{{ a.note }}</p>
        </div>
        <div v-if="a.can_decide && asking !== a.examiner" class="aa-act">
          <button type="button" class="pbtn is-outline is-sm" :disabled="saving" @click="ask(a)">طلب تعديلات</button>
          <button v-if="a.decision !== 'approved'" type="button" class="pbtn is-green is-sm" :disabled="saving" @click="decide(a, 'approve')">موافقة على الأرشفة</button>
        </div>
        <form v-if="asking === a.examiner" class="aa-form" @submit.prevent="decide(a, 'changes')">
          <label :for="`aa-note-${item.id}`">التعديلات المطلوبة</label>
          <textarea :id="`aa-note-${item.id}`" v-model.trim="note" rows="3" maxlength="2000" placeholder="تصل الطلاب والمشرف كما تكتبها" />
          <div class="aa-act">
            <button type="button" class="pbtn is-outline is-sm" @click="asking = ''">إلغاء</button>
            <button type="submit" class="pbtn is-cyan is-sm" :disabled="saving || !note">إعادة التقرير للطلاب</button>
          </div>
        </form>
      </li>
    </ul>

    <div v-if="error" class="aa-error"><ErrorDetails :info="error" /></div>

    <details v-if="item.history.length" class="aa-history">
      <summary>طلبات تعديل على نسخ سابقة ({{ item.history.length }})</summary>
      <p v-for="h in item.history" :key="h.at + h.examiner"><b>{{ h.examiner }}، {{ formatDate(h.at) }}</b>{{ h.note }}</p>
    </details>
  </section>
</template>

<script>
import ErrorDetails from '@/components/ui/ErrorDetails.vue'
import api from '@/services/api'
import { formatDate } from '@/utils/formatters'

export default {
  name: 'ArchiveApprovals',

  components: { ErrorDetails },

  props: {
    item: { type: Object, required: true }
  },

  emits: ['updated'],

  data() {
    return { asking: '', note: '', saving: false, error: null }
  },

  computed: {
    approved() {
      return this.item.approvals.filter((a) => a.decision === 'approved').length
    }
  },

  methods: {
    formatDate,

    statusOf(a) {
      const by = a.recorded_by ? `، سجّلها ${a.recorded_by}` : ''
      if (a.decision === 'approved') return `وافق في ${formatDate(a.decided_at)}${by}`
      if (a.decision === 'changes') return `طلب تعديلات في ${formatDate(a.decided_at)}${by}`
      if (this.item.stage === 'archived') return 'لا موافقة مسجّلة'
      if (a.mine) return a.can_decide ? 'بانتظار قرارك' : 'يُفتح قرارك بعد اعتماد التقرير وانعقاد المناقشة'
      return a.has_account ? 'لم يسجّل قراره بعد' : 'مناقش بلا حساب، تسجّل لجنة الإشراف قراره'
    },

    ask(a) {
      this.asking = a.examiner
      this.note = ''
      this.error = null
    },

    async decide(a, decision) {
      this.saving = true
      this.error = null
      try {
        const { data } = await api.post(`/projects/${this.item.id}/archive-decisions`, { examiner: a.examiner, decision, note: decision === 'changes' ? this.note : null })
        this.asking = ''
        this.$toast?.success(decision === 'changes' ? 'أُعيد التقرير للطلاب مع التعديلات المطلوبة' : data.stage === 'archived' ? 'اكتملت الموافقات، وأُضيف المشروع إلى الأرشيف' : 'سُجّلت الموافقة')
        this.$emit('updated', data)
      } catch (err) {
        this.error = err.normalized
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style scoped>
.aa { display: flex; flex-direction: column; gap: 10px; }
.aa-title { font-size: 15px; font-weight: 800; color: var(--color-text-900); }
.aa-title small { margin-inline-start: 6px; font-size: 13px; font-weight: 600; color: var(--color-text-600); }
.aa-empty { font-size: 13.5px; color: var(--color-text-600); }
.aa-list { display: flex; flex-direction: column; gap: 8px; }
.aa-list li { --tone: var(--color-text-400); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; padding: 12px 16px; border-radius: 4px; background: var(--color-surface); box-shadow: inset -4px 0 0 var(--tone), inset 0 0 0 1px var(--color-border); }
.aa-list li.is-approved { --tone: var(--ucas-green); }
.aa-list li.is-changes { --tone: var(--color-error); }
.aa-who { flex: 1 1 260px; min-width: 0; }
.aa-who b { display: block; font-size: 14px; font-weight: 700; color: var(--color-text-900); }
.aa-who span { font-size: 13px; color: var(--color-text-600); }
.aa-who p { margin-top: 6px; font-size: 13.5px; line-height: 1.8; color: var(--color-text-900); white-space: pre-line; overflow-wrap: anywhere; }
.aa-act { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.aa-form { flex: 1 1 100%; display: flex; flex-direction: column; gap: 8px; }
.aa-form label { font-size: 13px; font-weight: 700; color: var(--color-text-700); }
.aa-form textarea { width: 100%; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: 4px; font: inherit; font-size: 14px; color: var(--color-text-900); background: var(--color-surface); }
.aa-form textarea:focus { outline: 0; border-color: var(--ucas-blue); }
.aa-error { padding: 14px 16px; border-radius: 4px; background: var(--color-surface); box-shadow: inset -4px 0 0 var(--color-error), inset 0 0 0 1px var(--color-border); }
.aa-history summary { cursor: pointer; font-size: 13px; font-weight: 700; color: var(--ucas-blue); }
.aa-history p { margin-top: 8px; padding-inline-start: 12px; border-inline-start: 2px solid var(--color-border); font-size: 13.5px; line-height: 1.8; color: var(--color-text-700); white-space: pre-line; }
.aa-history p b { display: block; font-size: 12.5px; color: var(--color-text-600); }
</style>
