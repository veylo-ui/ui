import { describe, expect, it, vi } from 'vitest'
import { ariaAttr, dataAttr, isClient, isDefined, noop, validateEnum, warnDev } from '../index'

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

  it('formats HTML presence dataAttr and ARIA ariaAttr values', () => {
    expect(dataAttr(true)).toBe('')
    expect(dataAttr(1)).toBe('')
    expect(dataAttr(false)).toBeUndefined()
    expect(dataAttr(undefined)).toBeUndefined()

    expect(ariaAttr(true)).toBe('true')
    expect(ariaAttr(false)).toBeUndefined()
    expect(ariaAttr(null)).toBeUndefined()
  })

  it('formats structured dev warnings', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    warnDev('Button', 'Icon-only button requires an accessible label.', 'Provide `aria-label`.')
    expect(spy).toHaveBeenCalledWith(
      '[Veylo UI][Button] Icon-only button requires an accessible label.\nFix: Provide `aria-label`.',
    )
    spy.mockRestore()
  })

  it('validates canonical enums while ignoring undefined', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const sizes = ['sm', 'md', 'lg'] as const

    validateEnum('Button', 'size', undefined, sizes)
    validateEnum('Button', 'size', 'md', sizes)
    expect(spy).not.toHaveBeenCalled()

    validateEnum('Button', 'size', 'xl', sizes)
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('Invalid `size` value "xl"'))
    spy.mockRestore()
  })
})
