let lockCount = 0

export function lockScroll() {
  lockCount += 1
  if (lockCount > 1) return

  const { body, documentElement } = document
  documentElement.classList.add('is-locked')
  const before = body.getBoundingClientRect()
  body.style.overflow = 'hidden'
  const after = body.getBoundingClientRect()
  const left = before.left - after.left
  const right = after.right - before.right
  if (left > 0) body.style.paddingLeft = `${left}px`
  if (right > 0) body.style.paddingRight = `${right}px`
}

export function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1)
  if (lockCount > 0) return

  document.documentElement.classList.remove('is-locked')
  document.body.style.overflow = ''
  document.body.style.paddingRight = ''
  document.body.style.paddingLeft = ''
}
