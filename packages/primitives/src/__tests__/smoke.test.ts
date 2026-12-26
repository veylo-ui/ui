import { describe, expect, it } from 'vitest'
import { definePrimitiveMeta } from '../index'

describe('@veylo-ui/primitives', () => {
  it('defines typed primitive metadata without Vue runtime dependency', () => {
    const meta = definePrimitiveMeta({
      name: 'conversation',
      slots: ['root', 'viewport', 'scroll-to-bottom'],
    })

    expect(meta.name).toBe('conversation')
    expect(meta.slots).toEqual(['root', 'viewport', 'scroll-to-bottom'])
  })
})
