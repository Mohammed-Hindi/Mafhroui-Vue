<template>
  <section class="sy-card">
    <header class="sy-head"><div><h3>سجل المزامنات</h3><p>يمكن التراجع عن آخر مزامنة فقط، وتعود البيانات كما كانت قبلها.</p></div></header>
    <EmptyState v-if="!items.length" :icon="History" title="لا توجد مزامنات في هذا الفصل" description="أول مزامنة تعتمدها ستظهر هنا مع من نفّذها ووقتها." />
    <ul v-else class="sy-history">
      <li v-for="b in items" :key="b.id" :class="`is-${b.status}`">
        <div class="sy-history-main">
          <b>{{ b.files.join('، ') }}</b>
          <small>{{ b.by || 'حساب محذوف' }} · {{ formatDateTime(b.applied_at) }}<template v-if="b.reverted_at"> · تم التراجع عنها {{ formatDateTime(b.reverted_at) }}</template></small>
        </div>
        <span class="sy-history-sum">{{ describe(b.summary) }}</span>
        <BaseButton v-if="b.can_revert" variant="outline" size="sm" :icon="Undo2" @click="$emit('revert', b)">تراجع</BaseButton>
      </li>
    </ul>
  </section>
</template>

<script>
import { History, Undo2 } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { formatDateTime } from '@/utils/formatters'

export default {
  name: 'SyncHistory',

  components: { BaseButton, EmptyState },

  props: {
    items: { type: Array, default: () => [] }
  },

  emits: ['revert'],

  data() {
    return { History, Undo2 }
  },

  methods: {
    formatDateTime,

    describe({ students, teams }) {
      const parts = [
        [students.added, 'طالب جديد'], [students.updated + students.restored, 'طالب محدّث'],
        [teams.added, 'مجموعة جديدة'], [teams.updated, 'مجموعة محدّثة']
      ].filter(([n]) => n).map(([n, label]) => `${n} ${label}`)
      return parts.join(' · ') || 'بلا تغييرات'
    }
  }
}
</script>
