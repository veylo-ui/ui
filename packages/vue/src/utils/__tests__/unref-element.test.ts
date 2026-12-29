import { describe, expect, it } from 'vitest'
import { Fragment, shallowRef, watch } from 'vue'
import { useElementRef } from '../../composables/use-element-ref'
import { unrefElement } from '../unref-element'

describe('unrefElement & useElementRef', () => {
  it('unwraps raw elements, Refs, getters, and component instances with element $el', () => {
    const fakeEl = { nodeType: 1, tagName: 'BUTTON' } as unknown as HTMLElement
    const fakeRef = shallowRef<HTMLElement | null>(fakeEl)

    expect(unrefElement(fakeEl)).toBe(fakeEl)
    expect(unrefElement(fakeRef)).toBe(fakeEl)
    expect(unrefElement(() => fakeEl)).toBe(fakeEl)
    expect(unrefElement({ $el: fakeEl })).toBe(fakeEl)
    expect(unrefElement(null)).toBeNull()
    expect(unrefElement(undefined)).toBeNull()
    expect(unrefElement({ nodeType: 8 })).toBeNull()
  })

  it('finds the first element node inside Fragment-root component instances', () => {
    const anchor = { nodeType: 8 }
    const linkEl = {
      nodeType: 1,
      tagName: 'A',
      getAttribute: (name: string) => (name === 'data-slot'
        ? 'root'
        : null),
      nextSibling: anchor,
    }
    const commentStart = { nodeType: 8, nextSibling: linkEl }

    const fragmentComponent = {
      $el: commentStart,
      $: {
        vnode: {
          props: { 'data-slot': 'root' },
        },
        subTree: {
          type: Fragment,
          el: commentStart,
          anchor,
        },
      },
    }

    expect(unrefElement(fragmentComponent)).toBe(linkEl)
  })

  it('useElementRef unwraps component instances and avoids redundant triggers on same element', () => {
    const [el, setEl] = useElementRef<HTMLElement>()
    const fakeEl = { nodeType: 1, tagName: 'A' } as unknown as HTMLElement
    let triggerCount = 0

    watch(el, () => {
      triggerCount += 1
    }, { flush: 'sync' })

    expect(el.value).toBeNull()

    setEl({ $el: fakeEl })
    expect(el.value).toBe(fakeEl)
    expect(triggerCount).toBe(1)

    // Re-invoking with the same underlying element must not re-trigger watchers
    setEl(fakeEl)
    expect(triggerCount).toBe(1)

    setEl(null)
    expect(el.value).toBeNull()
    expect(triggerCount).toBe(2)
  })
})
