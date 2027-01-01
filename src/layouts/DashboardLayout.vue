<template>
  <div :class="['min-h-screen bg-bg flex relative', isSuperAdmin && 'ucas-portal sa-skin', fits && 'is-fit', dense && 'is-dense']" @mouseover="dense && showCut($event)">
    <template v-if="!isSuperAdmin">
      <WaterBackground />
      <div aria-hidden="true" class="pointer-events-none fixed inset-0 overflow-hidden">
        <span class="animate-blob absolute rounded-pill w-[420px] h-[420px] bg-primary-500/[0.05] -top-40 -end-32" />
        <span class="animate-blob absolute rounded-pill w-[340px] h-[340px] bg-accent-500/[0.05] top-1/2 -start-28" style="animation-delay:3s" />
        <span class="animate-blob absolute rounded-pill w-[280px] h-[280px] bg-secondary-500/[0.04] bottom-0 end-1/4" style="animation-delay:5s" />
      </div>
    </template>

    <AppSidebar :nav-items="navItems" :role-label="roleLabel" />

    <button
      v-if="isSuperAdmin"
      type="button"
      :class="['portal-burger lg:hidden', sidebarOpen && 'is-open']"
      :aria-expanded="sidebarOpen"
      aria-controls="app-sidebar"
      :aria-label="sidebarOpen ? 'إغلاق القائمة' : 'فتح القائمة'"
      @click="toggleSidebar"
    >
      <span /><span /><span />
    </button>

    <div class="portal-column flex-1 flex flex-col min-w-0">
      <PortalTopbar v-if="isSuperAdmin" />
      <AppTopbar v-else />

      <main class="flex-1 px-4 lg:px-6 py-6">
        <router-view v-slot="{ Component }">
          <transition
            enter-active-class="transition duration-fast ease-standard"
            enter-from-class="opacity-0"
            mode="out-in"
            @after-leave="syncFit"
            @before-enter="syncFit"
          >
            <component :is="Component" :key="isSuperAdmin ? $route.path : undefined" :class="isSuperAdmin && 'portal-page'" />
          </transition>
        </router-view>
      </main>

      <footer v-if="isSuperAdmin" class="portal-footer">
        <div class="portal-footer-in px-4 lg:px-6">
          <span>{{ year }} © جميع الحقوق محفوظة لـ <router-link :to="homeRoute">منصة {{ appName }}</router-link> في <a href="https://www.ucas.edu.ps" target="_blank" rel="noopener">الكلية الجامعية للعلوم التطبيقية</a></span>
          <span class="portal-footer-devs"><span class="portal-footer-devs-label">طوّر بواسطة</span> {{ devs.join(' · ') }}</span>
        </div>
      </footer>
    </div>

    <BackToTop v-if="isSuperAdmin" />
  </div>
</template>

<script>
import { mapState, mapActions } from 'pinia'
import BackToTop from '@/components/shared/BackToTop.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import PortalTopbar from '@/components/layout/PortalTopbar.vue'
import WaterBackground from '@/components/shared/WaterBackground.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useUiStore } from '@/stores/ui.store'
import { NAV_ITEMS_BY_ROLE } from '@/utils/navConfig'
import { ROLE_LABELS, APP_NAME, DENSE_TABLE_ROLES } from '@/utils/constants'

export default {
  name: 'DashboardLayout',

  components: { AppSidebar, AppTopbar, BackToTop, PortalTopbar, WaterBackground },

  data() {
    return {
      year: new Date().getFullYear(),
      fit: this.$route.meta.fit,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      appName: APP_NAME,
      devs: ['انس محمد الشنطي', 'محمد زياد الغول', 'محمد رفعت سامي النونو', 'محمد هشام الهندي']
    }
  },

  computed: {
    ...mapState(useAuthStore, ['userRole', 'homeRoute', 'usesPortal']),
    ...mapState(useUiStore, ['sidebarOpen', 'pendingProposals']),

    isSuperAdmin() {
      return this.usesPortal
    },

    dense() {
      return DENSE_TABLE_ROLES.includes(this.userRole)
    },

    fits() {
      return Boolean(this.fit) && this.viewport.width >= 1024 && this.viewport.height >= this.fit
    },

    navItems() {
      const items = NAV_ITEMS_BY_ROLE[this.userRole] || []
      if (!this.pendingProposals) return items
      const mark = (arr) => arr.map((it) => (it.to && it.to.endsWith('/proposals') ? { ...it, badge: this.pendingProposals } : it))
      const grouped = items[0] && Object.prototype.hasOwnProperty.call(items[0], 'items')
      return grouped ? items.map((g) => ({ ...g, items: mark(g.items) })) : mark(items)
    },

    reviewsProposals() {
      return JSON.stringify(NAV_ITEMS_BY_ROLE[this.userRole] || []).includes('/proposals')
    },

    roleLabel() {
      return ROLE_LABELS[this.userRole] || ''
    }
  },

  watch: {
    isSuperAdmin: {
      immediate: true,
      handler(on) {
        if (on) document.documentElement.setAttribute('data-brand', 'ucas')
        else document.documentElement.removeAttribute('data-brand')
      }
    }
  },

  created() {
    if (this.reviewsProposals) this.fetchPendingProposals()
  },

  mounted() {
    window.addEventListener('resize', this.measure)
  },

  beforeUnmount() {
    window.removeEventListener('resize', this.measure)
    document.documentElement.removeAttribute('data-brand')
  },

  methods: {
    showCut(event) {
      const cell = event.target.closest?.('tbody td')
      if (!cell || cell.title) return
      const cut = [cell, ...cell.querySelectorAll('.mb-line, .mb-name')].some((el) => el.scrollWidth > el.clientWidth + 1)
      if (cut) cell.title = cell.innerText.replace(/\s+/g, ' ').trim()
    },

    syncFit() {
      this.fit = this.$route.meta.fit
    },

    measure() {
      this.viewport = { width: window.innerWidth, height: window.innerHeight }
    },

    ...mapActions(useUiStore, ['toggleSidebar', 'fetchPendingProposals'])
  }
}
</script>
