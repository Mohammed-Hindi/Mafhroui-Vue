<template>
  <ErrorPage code="404" title="الصفحة غير موجودة">
    لا توجد صفحة على الرابط <b><bdi dir="ltr">{{ path }}</bdi></b>. تأكد من كتابته، أو ربما نُقلت الصفحة.
  </ErrorPage>
</template>

<script>
import ErrorPage from '@/components/shared/ErrorPage.vue'

export default {
  name: 'NotFoundPage',

  components: { ErrorPage },

  computed: {
    path() {
      const path = `/${[].concat(this.$route.params.pathMatch || []).join('/')}`
      return path.length > 80 ? `${path.slice(0, 80)}…` : path
    }
  }
}
</script>
