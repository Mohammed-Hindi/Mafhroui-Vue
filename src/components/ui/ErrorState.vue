<template>
  <div class="flex flex-col items-center justify-center text-center px-6 py-12">
    <span class="grid place-items-center w-16 h-16 rounded-pill bg-error-bg text-error mb-4">
      <AlertTriangle :size="28" />
    </span>
    <h3 class="font-cairo font-bold text-h3 text-text-900">{{ title }}</h3>
    <p class="mt-2 max-w-sm text-body-sm text-text-600">{{ message || details?.message || 'لم يصل رد من الخادم.' }}</p>
    <ErrorDetails v-if="details" :info="details" class="mt-3 max-w-md text-start" />
    <BaseButton variant="outline" class="mt-6" @click="$emit('retry')">إعادة المحاولة</BaseButton>
  </div>
</template>

<script>
import { AlertTriangle } from 'lucide-vue-next'
import BaseButton from './BaseButton.vue'
import ErrorDetails from './ErrorDetails.vue'
import { recallError } from '@/utils/errorDetails'

export default {
  name: 'ErrorState',
  components: { AlertTriangle, BaseButton, ErrorDetails },
  props: {
    title: { type: String, default: 'تعذّر تحميل البيانات' },
    message: { type: String, default: '' }
  },
  emits: ['retry'],

  data() {
    return { details: recallError(this.message) }
  }
}
</script>
