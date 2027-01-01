<template>
  <section id="projects" class="us-section scroll-mt-24">
    <div class="us-wrap">
      <h2 class="us-title">المشاريع المميّزة</h2>

      <p v-if="!shown.length" class="us-empty">ستظهر هنا المشاريع المميّزة فور اعتمادها من إدارة الكلية.</p>
      <ul v-else class="us-grid-3 us-picks">
        <li v-for="p in shown" :key="p.id">
          <router-link :to="{ name: 'project-showcase', params: { id: p.id } }" class="us-pick">
            <span class="us-pick-media">
              <img v-if="p.cover" :src="p.cover" alt="" loading="lazy">
              <UcasLogo v-else :size="64" />
            </span>
            <span class="us-pick-body">
              <small>{{ [p.program_name, p.degree].filter(Boolean).join(' · ') }}</small>
              <strong>{{ p.title }}</strong>
              <span>إشراف: {{ p.supervisor_name }}</span>
            </span>
          </router-link>
        </li>
      </ul>

      <div class="us-more">
        <router-link :to="{ name: 'projects-archive' }" class="us-btn">عرض المزيد</router-link>
      </div>
    </div>
  </section>
</template>

<script>
import UcasLogo from '@/components/icons/UcasLogo.vue'

const LIMIT = 6

export default {
  name: 'FeaturedProjects',

  components: { UcasLogo },

  props: {
    projects: { type: Array, default: () => [] }
  },

  computed: {
    shown() {
      return this.projects.slice(0, LIMIT)
    }
  }
}
</script>
