import { describe, expect, it, vi } from 'vitest'
import { shallowRef } from 'vue'
import { composeProps } from '../compose-props'

describe('composeProps', () => {
  it('fans out multiple function refs and Ref objects to the same element', () => {
    const fnRef = vi.fn()
    const objRef = shallowRef<Element | null>(null)
    const fakeEl = { tagName: 'BUTTON' } as unknown as Element

    const merged = composeProps(
      { ref: fnRef },
      { ref: objRef },
    )

    expect(typeof merged.ref).toBe('function')
    ;(merged.ref as (el: Element | null, refs: Record<string, unknown>) => void)(fakeEl, {})

    expect(fnRef).toHaveBeenCalledWith(fakeEl, {})
    expect(objRef.value).toBe(fakeEl)
  })

  it('returns a stable cached ref callback identity across repeated merges', () => {
    const fnRef = vi.fn()
    const objRef = shallowRef<Element | null>(null)

    const first = composeProps({ ref: fnRef }, { ref: objRef })
    const second = composeProps({ ref: fnRef }, { ref: objRef })

    expect(first.ref).toBe(second.ref)

    const single = composeProps({ ref: fnRef })
    expect(single.ref).toBe(fnRef)
  })

  it('deduplicates and joins space-delimited ARIA attributes', () => {
    const merged = composeProps(
      {
        'aria-describedby': 'hint-1 error-1',
        'aria-labelledby': 'label-a',
        'aria-controls': 'panel-1',
      },
      {
        'aria-describedby': 'error-1 tooltip-2',
        'aria-labelledby': 'label-b label-a',
        'aria-controls': 'panel-2',
      },
    )

    expect(merged['aria-describedby']).toBe('hint-1 error-1 tooltip-2')
    expect(merged['aria-labelledby']).toBe('label-a label-b')
    expect(merged['aria-controls']).toBe('panel-1 panel-2')
  })

  it('merges class and style via Vue mergeProps while preserving non-ARIA props', () => {
    const merged = composeProps(
      {
        class: 'custom-btn',
        style: { opacity: '0.9' },
        id: 'user-id',
      },
      {
        class: 'button button--md',
        style: { cursor: 'pointer' },
        type: 'button',
      },
    )

    expect(merged.class).toBe('custom-btn button button--md')
    expect(merged.style).toEqual({ opacity: '0.9', cursor: 'pointer' })
    expect(merged.id).toBe('user-id')
    expect(merged.type).toBe('button')
  })

  it('runs consumer event handlers before primitive handlers and respects preventDefault()', () => {
    const order: string[] = []
    const primitiveHandler = vi.fn(() => order.push('primitive'))

    const event = {
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true
      },
    }

    const consumerPreventing = vi.fn((e: typeof event) => {
      order.push('consumer')
      e.preventDefault()
    })

    const merged = composeProps(
      { onClick: consumerPreventing },
      { onClick: primitiveHandler },
    )

    ;(merged.onClick as (e: typeof event) => void)(event)

    expect(order).toEqual(['consumer'])
    expect(primitiveHandler).not.toHaveBeenCalled()
  })

  it('runs all chained handlers in order when default is not prevented', () => {
    const order: string[] = []
    const merged = composeProps(
      {
        onClick: () => order.push('first'),
      },
      {
        onClick: [
          () => order.push('second'),
          () => order.push('third'),
        ],
      },
    )

    ;(merged.onClick as (e: { defaultPrevented: boolean }) => void)({ defaultPrevented: false })

    expect(order).toEqual(['first', 'second', 'third'])
  })
})
