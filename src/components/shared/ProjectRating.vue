<template>
  <div v-if="discussants || featured" class="pj-rating">
    <span
      v-if="discussants"
      class="pj-rating-stars"
      :aria-label="`مميّز — ترشيح المناقشين: ${nominations} من ${discussants}`"
      :title="`مميّز: رشّحه ${nominations} من ${discussants} من المناقشين`"
    >
      <Star v-for="i in discussants" :key="i" :size="size" :class="{ 'is-on': i <= nominations }" :fill="i <= nominations ? 'currentColor' : 'none'" />
      <small>{{ nominations }} من {{ discussants }}</small>
    </span>
    <span v-if="featured && !hideBadge" class="pj-rating-crown" title="يظهر في معرض المشاريع">
      <Crown :size="size" /> مشروع مرموق
    </span>
    <small v-if="featured" class="pj-rating-by">{{ chosenBy }}</small>
  </div>
</template>

<script>
import { Crown, Star } from 'lucide-vue-next'
import { formatDate } from '@/utils/formatters'

export default {
  name: 'ProjectRating',

  components: { Crown, Star },

  props: {
    stars: { type: Object, default: () => ({ nominations: 0, discussants: 0 }) },
    featured: { type: Boolean, default: false },
    featuredBy: { type: String, default: '' },
    featuredAt: { type: String, default: '' },
    hideBadge: { type: Boolean, default: false },
    size: { type: Number, default: 15 }
  },

  computed: {
    chosenBy() {
      if (!this.featuredBy) return 'لم يُسجَّل من اختاره'
      return this.featuredAt ? `اختاره ${this.featuredBy} في ${formatDate(this.featuredAt)}` : `اختاره ${this.featuredBy}`
    },
    nominations() {
      return Number(this.stars?.nominations) || 0
    },
    discussants() {
      return Number(this.stars?.discussants) || 0
    }
  }
}
</script>

<style scoped>
.pj-rating-by { font-size: 12.5px; font-weight: 600; color: var(--color-text-600); }
</style>
