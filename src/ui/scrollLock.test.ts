import { describe, expect, it } from 'vitest'
import { lockScroll } from './scrollLock'

describe('holding the page still behind sheets', () => {
  it('is released by the last one to let go, whatever the order', () => {
    const body = { style: { overflow: '' } }
    const a = lockScroll(body)
    const b = lockScroll(body)
    expect(body.style.overflow).toBe('hidden')
    a()
    expect(body.style.overflow).toBe('hidden')
    b()
    expect(body.style.overflow).toBe('')
  })

  it('survives two sheets letting go and taking hold again in the same moment (what froze the skill tree)', () => {
    const body = { style: { overflow: '' } }
    let a = lockScroll(body)
    let b = lockScroll(body)
    // Both re-run at once: every release first, then every hold, as React does.
    a(); b()
    a = lockScroll(body); b = lockScroll(body)
    b(); a()
    expect(body.style.overflow).toBe('')
  })

  it('lets go once only', () => {
    const body = { style: { overflow: 'auto' } }
    const a = lockScroll(body)
    const b = lockScroll(body)
    a(); a(); a()
    expect(body.style.overflow).toBe('hidden')
    b()
    expect(body.style.overflow).toBe('auto')
  })
})
