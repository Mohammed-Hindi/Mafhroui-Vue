<template>
  <main class="ep">
    <section class="ep-card">
      <header class="ep-brand"><UcasLogo :size="40" /><b>مسار</b></header>
      <p class="ep-code">{{ code }}</p>
      <h1 class="ep-title">{{ title }}</h1>
      <p class="ep-text"><slot /></p>
      <div class="ep-actions">
        <router-link :to="home" class="pbtn is-cyan">{{ signedIn ? 'العودة إلى لوحتي' : 'العودة للرئيسية' }}</router-link>
        <button v-if="canGoBack" type="button" class="pbtn is-outline" @click="$router.back()">الصفحة السابقة</button>
      </div>
    </section>
  </main>
</template>

<script>
import { mapState } from 'pinia'
import UcasLogo from '@/components/icons/UcasLogo.vue'
import { useAuthStore } from '@/stores/auth.store'

export default {
  name: 'ErrorPage',

  components: { UcasLogo },

  props: {
    code: { type: String, required: true },
    title: { type: String, required: true }
  },

  data() {
    return { canGoBack: !!window.history.state?.back }
  },

  computed: {
    ...mapState(useAuthStore, ['isAuthenticated', 'user', 'homeRoute']),

    signedIn() {
      return !!(this.isAuthenticated && this.user)
    },

    home() {
      return this.signedIn ? this.homeRoute : { name: 'landing' }
    }
  },

  mounted() {
    document.documentElement.setAttribute('data-brand', 'ucas')
  },

  beforeUnmount() {
    document.documentElement.removeAttribute('data-brand')
  }
}
</script>

<style scoped>
.ep { display: grid; place-items: center; min-height: 100vh; min-height: 100dvh; padding: 24px 16px; background: var(--color-bg); }
.ep-card { width: 100%; max-width: 480px; padding: 32px; border: 1px solid var(--color-border); border-radius: 4px; background: var(--color-surface); }
.ep-brand { display: flex; align-items: center; gap: 10px; padding-bottom: 20px; border-bottom: 1px solid var(--color-border); font-size: 18px; font-weight: 700; color: var(--color-text-900); }
.ep-code { margin: 28px 0 0; font-size: 56px; font-weight: 800; line-height: 1; color: var(--portal-cyan); }
.ep-title { margin: 14px 0 0; font-size: 22px; font-weight: 700; line-height: 1.5; color: var(--color-text-900); }
.ep-text { margin: 6px 0 0; font-size: 15px; line-height: 1.9; color: var(--color-text-600); overflow-wrap: anywhere; }
.ep-text :deep(b) { font-weight: 700; color: var(--color-text-900); }
.ep-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }
:root[data-theme="dark"] .ep-code { color: #6AB4F5; }
:root[data-theme="dark"] .ep-actions .is-outline { border-color: #6AB4F5; color: #6AB4F5; }
@media (max-width: 480px) {
  .ep-card { padding: 24px 20px; }
  .ep-actions .pbtn { flex: 1 1 100%; }
}
</style>
