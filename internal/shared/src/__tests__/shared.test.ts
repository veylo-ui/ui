import { describe, expect, it, vi } from 'vitest'
import { isClient, isDefined, noop, warnDev } from '../index'

describe('@veylo-ui/internal-shared', () => {
  it('detects non-browser node environment safely for SSR', () => {
    expect(isClient).toBe(false)
  })

  it('provides stateless utility helpers', () => {
    expect(noop()).toBeUndefined()
    expect(isDefined(0)).toBe(true)
    expect(isDefined('')).toBe(true)
    expect(isDefined(false)).toBe(true)
    expect(isDefined(undefined)).toBe(false)
    expect(isDefined(null)).toBe(false)
  })

  it('formats structured dev warnings', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    warnDev('Button', 'Icon-only button requires an accessible label.', 'Provide `aria-label`.')
    expect(spy).toHaveBeenCalledWith(
      '[Veylo UI][Button] Icon-only button requires an accessible label.\nFix: Provide `aria-label`.',
    )
    spy.mockRestore()
  })
})
