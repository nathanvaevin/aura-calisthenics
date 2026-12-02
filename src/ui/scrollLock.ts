/**
 * Holding the page still behind something that covers it (a sheet, a turned card).
 *
 * Several things may hold it at once: a sheet opened from a sheet. Each used to
 * remember what the page's `overflow` was when it opened and put that back when
 * it closed; two of them re-running in the same moment remembered each other's
 * lock, and the page stayed locked after both were gone: the skill tree would
 * not scroll until the page was loaded again. So the holds are counted here:
 * the page is locked by the first and released by the last, whatever the order.
 */
let holds = 0
let before = ''

/** Hold the page still. Returns the release, which is safe to call more than once. */
export function lockScroll(body: { style: { overflow: string } } = document.body): () => void {
  if (holds === 0) {
    before = body.style.overflow
    body.style.overflow = 'hidden'
  }
  holds++
  let held = true
  return () => {
    if (!held) return
    held = false
    holds--
    if (holds === 0) body.style.overflow = before
  }
}
