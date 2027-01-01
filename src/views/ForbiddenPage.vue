<template>
  <ErrorPage code="403" title="لا تملك صلاحية لهذه الصفحة">
    <template v-if="role">أنت داخل بحساب <b>{{ role }}</b>، وهذه الصفحة مخصصة لدور آخر.</template>
    <template v-else>هذه الصفحة تحتاج حسابًا له صلاحية الوصول إليها.</template>
  </ErrorPage>
</template>

<script>
import { mapState } from 'pinia'
import ErrorPage from '@/components/shared/ErrorPage.vue'
import { useAuthStore } from '@/stores/auth.store'
import { ROLE_LABELS } from '@/utils/constants'

export default {
  name: 'ForbiddenPage',

  components: { ErrorPage },

  computed: {
    ...mapState(useAuthStore, ['user']),

    role() {
      return ROLE_LABELS[this.user?.role] || ''
    }
  }
}
</script>
