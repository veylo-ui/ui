import { definePrimitive } from '@ui-sdk/core'
import { button as buttonPrimitive } from '@ui-sdk/core/button'
import { providePartAttributes, usePrimitive } from '@ui-sdk/vue/primitive'
import { describe, expect, it } from 'vitest'
import { createRenderer, defineComponent, h, nextTick, ref, useAttrs } from 'vue'
import { useElementRef } from '../use-element-ref'
import { useSlot } from '../use-slot'

interface MockElement {
  nodeType: 1
  tag: string
  tagName: string
  localName: string
  props: Record<string, unknown>
  children: MockNode[]
  parent: MockElement | null
  focused: boolean
  matches: () => false
  closest: () => null
  addEventListener: () => void
  removeEventListener: () => void
  getAttribute: (key: string) => unknown
  hasAttribute: (key: string) => boolean
  focus: () => void
}

type MockNode = MockElement | { nodeType: 3 | 8, text: string, parent: MockElement | null }

function createMockHost() {
  const { createApp } = createRenderer<MockNode, MockElement>({
    patchProp(el, key, _prev, next) {
      if (next == null)
        delete el.props[key]
      else
        el.props[key] = next
    },
    insert(child, parent, anchor) {
      child.parent = parent
      if (anchor) {
        const index = parent.children.indexOf(anchor)
        if (index !== -1) {
          parent.children.splice(index, 0, child)
          return
        }
      }
      parent.children.push(child)
    },
    remove(child) {
      if (!child.parent)
        return
      const index = child.parent.children.indexOf(child)
      if (index !== -1)
        child.parent.children.splice(index, 1)
      child.parent = null
    },
    createElement(tag): MockElement {
      return {
        nodeType: 1,
        tag,
        tagName: tag.toUpperCase(),
        localName: tag.toLowerCase(),
        props: {},
        children: [],
        parent: null,
        focused: false,
        matches: () => false,
        closest: () => null,
        addEventListener() {},
        removeEventListener() {},
        getAttribute(key) {
          return this.props[key] ?? null
        },
        hasAttribute(key) {
          return key in this.props
        },
        focus() {
          this.focused = true
        },
      }
    },
    createText(text) {
      return { nodeType: 3, text, parent: null }
    },
    createComment(text) {
      return { nodeType: 8, text, parent: null }
    },
    setText(node, text) {
      if ('text' in node)
        node.text = text
    },
    setElementText(el, text) {
      el.children = [
        { nodeType: 3, text, parent: el },
      ]
    },
    parentNode(node) {
      return node.parent
    },
    nextSibling(node) {
      if (!node.parent)
        return null
      const index = node.parent.children.indexOf(node)
      return index === -1
        ? null
        : (node.parent.children[index + 1] ?? null)
    },
  })

  const root: MockElement = {
    nodeType: 1,
    tag: 'root',
    tagName: 'ROOT',
    localName: 'root',
    props: {},
    children: [],
    parent: null,
    focused: false,
    matches: () => false,
    closest: () => null,
    addEventListener() {},
    removeEventListener() {},
    getAttribute() {
      return null
    },
    hasAttribute() {
      return false
    },
    focus() {},
  }

  return { createApp, root }
}

interface DemoOptions {
  active?: boolean
}

const demoPrimitive = definePrimitive({
  name: 'demo-slot',
  options: {
    active: 'boolean',
  },
  state: (options: DemoOptions) => ({
    active: Boolean(options.active),
  }),
  sync: (options: DemoOptions) => ({
    active: Boolean(options.active),
  }),
  api: () => ({}),
  slots: slot => ({
    root: slot({
      attrs: state => ({
        'data-state': state.active ? 'active' : 'idle',
        'aria-disabled': 'false',
        'aria-describedby': 'ui-sdk-desc',
        'aria-labelledby': 'ui-sdk-title',
      }),
    }),
  }),
})

describe('useSlot', () => {
  it('tracks Vue 3.5 useAttrs() across 0 -> N -> M -> 0 transitions (with providePartAttributes)', async () => {
    const { createApp, root } = createMockHost()
    const dynAttrs = ref<Record<string, unknown>>({})

    const Host = defineComponent({
      inheritAttrs: false,
      setup() {
        const attrs = useAttrs()
        const handle = usePrimitive(buttonPrimitive, () => ({ type: 'button' as const }))
        const bindings = useSlot(handle, 'root', () => ({
          attrs,
        }))
        return () => h('button', bindings.value, 'Go')
      },
    })

    const App = defineComponent({
      setup() {
        providePartAttributes(buttonPrimitive, (_slot, attributes) => ({
          ...attributes,
          'data-provider': 'on',
        }))
        return () => h(Host, { ...dynAttrs.value })
      },
    })

    createApp(App).mount(root)
    await nextTick()
    await nextTick()

    const el = root.children[0] as MockElement
    expect(el.props['data-provider']).toBe('on')
    expect(el.props['data-testid']).toBeUndefined()

    // 0 -> N
    dynAttrs.value = { 'data-testid': 'btn', 'aria-label': 'Save', 'id': 'save-1' }
    await nextTick()
    expect(el.props['data-testid']).toBe('btn')
    expect(el.props['aria-label']).toBe('Save')
    expect(el.props.id).toBe('save-1')

    // N -> M
    dynAttrs.value = { 'data-testid': 'btn-2', 'aria-label': 'Saved', 'id': 'save-2' }
    await nextTick()
    expect(el.props['data-testid']).toBe('btn-2')
    expect(el.props['aria-label']).toBe('Saved')
    expect(el.props.id).toBe('save-2')

    // N -> 0
    dynAttrs.value = {}
    await nextTick()
    expect(el.props['data-testid']).toBeUndefined()
    expect(el.props['aria-label']).toBeUndefined()
  })

  it('merges internal ref stably via @ui-sdk bothRefs without hijacking component ref / defineExpose', async () => {
    const { createApp, root } = createMockHost()
    const tick = ref(0)
    const compRef = ref<{ el: MockElement | null, focus: () => void } | null>(null)
    const observedRefs: unknown[] = []

    const Host = defineComponent({
      inheritAttrs: false,
      props: { tick: Number },
      setup(props, { expose }) {
        const attrs = useAttrs()
        const [el, setEl] = useElementRef<HTMLElement>()
        const handle = usePrimitive(buttonPrimitive, () => ({ type: 'button' as const }))
        const bindings = useSlot(handle, 'root', () => ({
          attrs,
          ref: setEl,
          extend: {
            'data-tick': String(props.tick),
          },
        }))

        expose({
          el,
          focus: () => el.value?.focus(),
        })

        return () => {
          observedRefs.push(bindings.value.ref)
          return h('button', bindings.value, 'Click')
        }
      },
    })

    const App = defineComponent({
      setup() {
        return () => h(Host, { ref: compRef, tick: tick.value })
      },
    })

    createApp(App).mount(root)
    await nextTick()
    await nextTick()

    const el = root.children[0] as MockElement
    expect(compRef.value).toBeTruthy()
    expect(typeof compRef.value?.focus).toBe('function')
    expect(Object.is(compRef.value?.el, el)).toBe(true)

    compRef.value?.focus()
    expect(el.focused).toBe(true)

    // Re-evaluating useSlot keeps the exact same WeakMap-cached ref callback identity
    tick.value = 1
    await nextTick()
    expect(observedRefs.length).toBeGreaterThanOrEqual(2)
    expect(observedRefs[observedRefs.length - 1]).toBe(observedRefs[0])
  })

  it('applies extend AFTER handle.slot and skips undefined keys', async () => {
    const { createApp, root } = createMockHost()
    const busy = ref(true)

    const Host = defineComponent({
      inheritAttrs: false,
      setup() {
        const handle = usePrimitive(demoPrimitive, () => ({ active: false }))
        const bindings = useSlot(handle, 'root', () => ({
          extend: {
            'data-state': busy.value ? 'busy' : undefined,
            'aria-disabled': busy.value ? 'true' : undefined,
          },
        }))
        return () => h('div', bindings.value)
      },
    })

    createApp(Host).mount(root)
    await nextTick()

    const el = root.children[0] as MockElement
    // Post-slot extend wins over @ui-sdk default `data-state="idle"` and `aria-disabled="false"`
    expect(el.props['data-state']).toBe('busy')
    expect(el.props['aria-disabled']).toBe('true')

    // When extend returns undefined, @ui-sdk defaults remain intact
    busy.value = false
    await nextTick()
    expect(el.props['data-state']).toBe('idle')
    expect(el.props['aria-disabled']).toBe('false')
  })

  it('joins space-delimited ARIA attributes across rawAttrs, @ui-sdk, and extend while preserving yieldToAuthor', async () => {
    const { createApp, root } = createMockHost()
    const extraDescribedBy = ref<string | undefined>('veylo-err user-hint')
    const userAttrs = ref<Record<string, unknown>>({
      'aria-describedby': 'user-hint',
      'aria-labelledby': 'custom-title',
    })

    const Host = defineComponent({
      inheritAttrs: false,
      setup() {
        const attrs = useAttrs()
        const handle = usePrimitive(demoPrimitive, () => ({ active: false }))
        const bindings = useSlot(handle, 'root', () => ({
          attrs,
          extend: {
            'aria-describedby': extraDescribedBy.value,
          },
        }))
        return () => h('div', bindings.value)
      },
    })

    const App = defineComponent({
      setup() {
        return () => h(Host, { ...userAttrs.value })
      },
    })

    createApp(App).mount(root)
    await nextTick()

    const el = root.children[0] as MockElement
    // Three-way deduplicated merge: rawAttrs + @ui-sdk + extend
    expect(el.props['aria-describedby']).toBe('user-hint ui-sdk-desc veylo-err')
    // yieldToAuthor drops generated `ui-sdk-title` when author provides `aria-labelledby`
    expect(el.props['aria-labelledby']).toBe('custom-title')

    // Only @ui-sdk + extend (rawAttrs removed)
    userAttrs.value = {}
    extraDescribedBy.value = 'veylo-err'
    await nextTick()
    expect(el.props['aria-describedby']).toBe('ui-sdk-desc veylo-err')
    expect(el.props['aria-labelledby']).toBe('ui-sdk-title')

    // Only rawAttrs + @ui-sdk (extend removed)
    userAttrs.value = { 'aria-describedby': 'user-only' }
    extraDescribedBy.value = undefined
    await nextTick()
    expect(el.props['aria-describedby']).toBe('user-only ui-sdk-desc')
  })

  it('supports omitting options getter for minimal slots', async () => {
    const { createApp, root } = createMockHost()

    const Host = defineComponent({
      inheritAttrs: false,
      setup() {
        const handle = usePrimitive(demoPrimitive, () => ({ active: true }))
        const bindings = useSlot(handle, 'root')
        return () => h('div', bindings.value)
      },
    })

    createApp(Host).mount(root)
    await nextTick()

    const el = root.children[0] as MockElement
    expect(el.props['data-state']).toBe('active')
  })

  it('enforces callback-only ref at compile time (rejects Vue Ref objects)', () => {
    const _typeCheck = (handle: ReturnType<typeof usePrimitive<typeof buttonPrimitive>>) => {
      const badRef = ref<HTMLElement | null>(null)
      useSlot(
        handle,
        'root',
        // @ts-expect-error `@ui-sdk/vue` `bothRefs` only accepts callback refs, not Vue `Ref` objects
        () => ({ ref: badRef }),
      )
    }
    expect(typeof _typeCheck).toBe('function')
  })
})
