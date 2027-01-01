<template>
  <section id="projects" class="us-section scroll-mt-24">
    <div class="us-wrap">
      <h2 class="us-title">المشاريع المميّزة</h2>

      <p v-if="!shown.length" class="us-empty">ستظهر هنا المشاريع المميّزة فور اعتمادها من إدارة الكلية.</p>
      <ul v-else class="us-grid-3 us-picks">
        <li v-for="p in shown" :key="p.id">
          <ProjectCard :project="p" compact />
        </li>
      </ul>

      <div class="us-more">
        <router-link :to="{ name: 'projects-archive' }" class="us-btn">عرض المزيد</router-link>
      </div>
    </div>
  </section>
</template>

<script>
import ProjectCard from './ProjectCard.vue'

const LIMIT = 6

export default {
  name: 'FeaturedProjects',

  components: { ProjectCard },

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
