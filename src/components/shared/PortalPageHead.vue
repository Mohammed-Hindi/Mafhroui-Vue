<template>
  <div v-if="isSuperAdmin" class="portal-head mb-6">
    <h3 class="portal-title">{{ title }}</h3>
    <p v-if="subtitle" class="portal-head-sub">{{ subtitle }}</p>
    <slot />
  </div>
</template>

<script>
import { mapState } from 'pinia'
import { useAuthStore } from '@/stores/auth.store'
import { PORTAL_ROLES } from '@/utils/constants'

export default {
  name: 'PortalPageHead',

  props: {
    icon: { type: [Object, Function], default: null },
    color: { type: String, default: '' },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' }
  },

  computed: {
    ...mapState(useAuthStore, ['userRole']),
    isSuperAdmin() {
      return PORTAL_ROLES.includes(this.userRole)
    }
  }
}
</script>
