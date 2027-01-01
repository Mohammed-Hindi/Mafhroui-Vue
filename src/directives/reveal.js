const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      entry.target.classList.add('is-visible')
      io.unobserve(entry.target)
    })
  },
  { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
)

function observeAll(root) {
  if (root.classList?.contains('reveal')) io.observe(root)
  root.querySelectorAll?.('.reveal').forEach((el) => io.observe(el))
}

export function initRevealObserver() {
  observeAll(document.body)

  const mo = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return
        observeAll(node)
      })
    })
  })

  mo.observe(document.body, { childList: true, subtree: true })
}