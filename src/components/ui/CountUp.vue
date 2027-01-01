<template>
  <span ref="el">{{ display }}</span>
</template>

<script>
export default {
  name: 'CountUp',

  props: {
    value: { type: Number, required: true },
    duration: { type: Number, default: 1100 },
    formatter: { type: Function, default: null }
  },

  data() {
    return { display: '0', started: false, visible: false }
  },

  computed: {
    reducedMotion() {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }
  },

  watch: {
    value() {
      if (!this.visible) return
      if (this.reducedMotion) {
        this.display = this.formatted(this.value)
        return
      }
      this.animate()
    }
  },

  mounted() {
    this.display = this.formatted(this.reducedMotion ? this.value : 0)
    if (this.reducedMotion) return

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || this.started) return
          this.started = true
          this.visible = true
          this.animate()
          this.observer.disconnect()
        })
      },
      { threshold: 0.3 }
    )
    this.observer.observe(this.$refs.el)
  },

  beforeUnmount() {
    this.observer?.disconnect()
  },

  methods: {
    formatted(n) {
      const rounded = Math.round(n)
      return this.formatter ? this.formatter(rounded) : rounded.toLocaleString('en-US')
    },

    animate() {
      const start = performance.now()
      const to = this.value
      const step = (now) => {
        const progress = Math.min((now - start) / this.duration, 1)
        const eased = 1 - Math.pow(1 - progress, 3)
        this.display = this.formatted(to * eased)
        if (progress < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }
  }
}
</script>
