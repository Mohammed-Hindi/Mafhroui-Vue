<template>
  <section id="departments" ref="root" class="us-section is-gray scroll-mt-24">
    <div class="us-wrap">
      <h2 class="us-title">الأقسام والتخصصات</h2>
      <SkeletonLoader v-if="loading" variant="cards" :rows="4" />
      <p v-else-if="!departments.length" class="us-empty">لا توجد أقسام بعد</p>
      <div v-else class="us-grid-2">
        <article v-for="department in departments" :key="department.id" class="us-card">
          <h3>{{ department.name }}</h3>
          <ul>
            <li v-for="spec in department.specializations" :key="spec.id">
              {{ spec.name }} <small v-if="spec.degree">{{ DEGREE_LABELS[spec.degree] }}</small>
            </li>
          </ul>
        </article>
      </div>
    </div>
  </section>
</template>

<script>
import { reportFailure } from '@/utils/reportFailure'
import { ref } from 'vue'
import { mapState, mapActions } from 'pinia'
import { useLandingStore, DEGREE_LABELS } from '@/stores/landing.store'
import { gsap, titleIn, useScrollMotion } from '@/composables/useScrollMotion'

export default {
  name: 'DepartmentsSection',

  setup() {
    const root = ref(null)
    const store = useLandingStore()
    useScrollMotion(root, (el) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 80%' } })
      titleIn(tl, el.querySelector('.us-title'))
        .from(el.querySelectorAll('.us-card'), { y: 28, autoAlpha: 0, duration: 0.6, ease: 'power2.out', stagger: 0.12 }, '-=0.25')
    }, () => store.departments.length)
    return { root }
  },

  data() {
    return { DEGREE_LABELS }
  },

  computed: {
    ...mapState(useLandingStore, ['departments', 'departmentsLoading']),
    loading() {
      return this.departmentsLoading && !this.departments.length
    }
  },

  created() {
    if (!this.departments.length) this.fetchDepartments().catch(reportFailure('تعذّر تحميل الأقسام'))
  },

  methods: {
    ...mapActions(useLandingStore, ['fetchDepartments'])
  }
}
</script>
