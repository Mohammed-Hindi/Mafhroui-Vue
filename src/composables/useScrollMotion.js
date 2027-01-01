import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useScrollMotion(rootRef, build, deps) {
  let mm = null
  const run = () => {
    mm?.revert()
    if (!rootRef.value) return
    mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => build(rootRef.value), rootRef.value)
    ScrollTrigger.refresh()
  }
  onMounted(() => nextTick(run))
  if (deps) watch(deps, () => nextTick(run))
  onBeforeUnmount(() => mm?.revert())
}

export function titleIn(tl, el) {
  tl.from(el, { y: 18, autoAlpha: 0, duration: 0.6, ease: 'power2.out' })
  return tl
}

export { gsap }
