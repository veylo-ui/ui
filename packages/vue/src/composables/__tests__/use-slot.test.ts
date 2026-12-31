import type { Primitive } from '@ui-sdk/core'
import type { PrimitiveHandle } from '@ui-sdk/vue/primitive'
import { definePrimitive } from '@ui-sdk/core'
import { button as buttonPrimitive } from '@ui-sdk/core/button'
import { providePartAttributes, usePrimitive } from '@ui-sdk/vue/primitive'
import { describe, expect, it, vi } from 'vitest'
import { createRenderer, defineComponent, h, nextTick, ref, useAttrs } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { useElementRef } from '../use-element-ref'
import { useSlot } from '../use-slot'

interface MockElement {
  nodeType: 1
  tag: string
  tagName: string
  localName: string
  readonly id: string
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
        get id() {
          return typeof this.props.id === 'string'
            ? this.props.id
            : ''
        },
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
    get id() {
      return typeof this.props.id === 'string'
        ? this.props.id
        : ''
    },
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

function createMockHandle(
  slotImpl: (
    slot: string,
    slotProps: unknown,
    user: Record<string, unknown> | undefined,
  ) => Record<string, unknown> = (_slot, _props, user) => ({ ...user }),
) {
  const slot = vi.fn(slotImpl)
  return {
    handle: { slot } as unknown as PrimitiveHandle<Primitive>,
    slot,
  }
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
      role: 'region',
      attrs: state => ({
        'class': 'sdk-cls',
        'style': 'position: absolute; top: 10px',
        'data-state': state.active ? 'active' : 'idle',
        'aria-disabled': 'false',
        'aria-describedby': 'ui-sdk-desc',
        'aria-labelledby': 'ui-sdk-gen-title',
        'aria-controls': 'sdk-ctrl',
        'aria-owns': 'sdk-own',
        'aria-flowto': 'sdk-flow',
      }),
    }),
  }),
})

describe('useSlot — unit acceptance (U01–U09)', () => {
  it('u01: calls SDK once per evaluation, forwards slotProps, and keeps user undefined when no valid pre-slot input exists', () => {
    const { handle, slot } = createMockHandle((_name, _props, user) => ({
      'data-from-sdk': 'ok',
      ...user,
    }))

    // Omitting options getter
    const minimal = useSlot(handle, 'root')
    expect(minimal.value).toEqual({ 'data-from-sdk': 'ok' })
    expect(slot).toHaveBeenCalledTimes(1)
    expect(slot).toHaveBeenLastCalledWith('root', undefined, undefined)

    // Passing only slotProps (and undefined-only attrs/extend)
    const tick = ref(1)
    const withSlotProps = useSlot(handle, 'root', () => ({
      slotProps: { id: `item-${tick.value}` } as never,
      attrs: { id: undefined },
      extend: { 'data-extra': undefined },
    }))
    expect(withSlotProps.value).toEqual({ 'data-from-sdk': 'ok' })
    expect(slot).toHaveBeenCalledTimes(2)
    expect(slot).toHaveBeenLastCalledWith('root', { id: 'item-1' }, undefined)

    tick.value = 2
    expect(withSlotProps.value).toEqual({ 'data-from-sdk': 'ok' })
    expect(slot).toHaveBeenCalledTimes(3)
    expect(slot).toHaveBeenLastCalledWith('root', { id: 'item-2' }, undefined)
  })

  it('u02: combines class and style in [attrs, extend] order without mutating source objects', () => {
    const { handle, slot } = createMockHandle((_name, _props, user) => ({ ...user }))
    const attrs = Object.freeze({
      class: 'user-cls',
      style: { color: 'red' },
    })
    const extend = Object.freeze({
      class: 'ext-cls',
      style: { '--gap': '8px' },
    })

    const bindings = useSlot(handle, 'root', () => ({ attrs, extend }))
    const result = bindings.value

    expect(slot).toHaveBeenCalledTimes(1)
    const passedUser = slot.mock.calls[0]![2]
    expect(passedUser?.class).toEqual(['user-cls', 'ext-cls'])
    expect(passedUser?.style).toEqual([
      { color: 'red' },
      { '--gap': '8px' },
    ])
    expect(result.class).toEqual(['user-cls', 'ext-cls'])
    expect(result.style).toEqual([
      { color: 'red' },
      { '--gap': '8px' },
    ])
    // Source objects remain intact
    expect(attrs).toEqual({
      class: 'user-cls',
      style: { color: 'red' },
    })
    expect(extend).toEqual({
      class: 'ext-cls',
      style: { '--gap': '8px' },
    })
  })

  it('u03: classifies and reads each extend key only once per computation (getter runs once, uses first value)', () => {
    const { handle } = createMockHandle((_name, _props, user) => ({ ...user }))
    let titleReads = 0

    const bindings = useSlot(handle, 'root', () => ({
      extend: {
        class: 'ext-cls',
        get title() {
          titleReads += 1
          return `read-${titleReads}`
        },
      },
    }))

    expect(bindings.value.class).toBe('ext-cls')
    expect(bindings.value.title).toBe('read-1')
    expect(titleReads).toBe(1)
  })

  it('u04: flattens and deduplicates event arrays in first-seen order and returns bare function for single deduped callback', () => {
    const { handle, slot } = createMockHandle((_name, _props, user) => ({ ...user }))
    const a = () => 'a'
    const b = () => 'b'
    const c = () => 'c'

    const bindings = useSlot(handle, 'root', () => ({
      attrs: {
        onClick: [
          a,
          [b, a],
        ],
        onFocus: a,
        onKeydown: [a, a],
      },
      extend: {
        onClick: [b, c],
        onFocus: a,
        onKeydown: [a],
      },
    }))

    void bindings.value
    const passedUser = slot.mock.calls[0]![2]
    expect(passedUser?.onClick).toEqual([a, b, c])
    expect(passedUser?.onFocus).toBe(a)
    expect(passedUser?.onKeydown).toBe(a)
  })

  it('u05: passes through single-side nested attrs events, preserves old empty array when both sides are [], and preserves old value when extend is null', () => {
    const { handle, slot } = createMockHandle((_name, _props, user) => ({ ...user }))
    const a = () => 'a'
    const b = () => 'b'
    const nestedAttrsOnly = [
      a,
      [b],
    ]
    const oldEmptyArray: unknown[] = []

    const bindings = useSlot(handle, 'root', () => ({
      attrs: {
        onClick: nestedAttrsOnly,
        onFocus: oldEmptyArray,
        onBlur: a,
      },
      extend: {
        onFocus: [],
        onBlur: null,
        onKeyup: null,
      },
    }))

    void bindings.value
    const passedUser = slot.mock.calls[0]![2]
    // Single-side attrs event is forwarded untouched (not normalized)
    expect(passedUser?.onClick).toBe(nestedAttrsOnly)
    // Both sides [] -> merge returns undefined, preserving the previously copied empty array
    expect(passedUser?.onFocus).toBe(oldEmptyArray)
    // extend: null preserves existing attrs listener, and does not create key when attrs has none
    expect(passedUser?.onBlur).toBe(a)
    expect('onKeyup' in (passedUser ?? {})).toBe(false)
  })

  it('u06: routes onClick, onUpdate:modelValue, and on:custom to pre-slot events while treating once as a post-slot scalar attribute', () => {
    const { handle, slot } = createMockHandle((_name, _props, user) => ({
      ...user,
      once: 'sdk-once',
    }))
    const onClick = () => {}
    const onUpdate = () => {}
    const onCustom = () => {}

    const bindings = useSlot(handle, 'root', () => ({
      extend: {
        onClick,
        'onUpdate:modelValue': onUpdate,
        'on:custom': onCustom,
        'once': 'ext-once',
      },
    }))

    const result = bindings.value
    const passedUser = slot.mock.calls[0]![2]
    expect(passedUser?.onClick).toBe(onClick)
    expect(passedUser?.['onUpdate:modelValue']).toBe(onUpdate)
    expect(passedUser?.['on:custom']).toBe(onCustom)
    // `once` is NOT passed pre-slot; it overrides SDK post-slot
    expect('once' in (passedUser ?? {})).toBe(false)
    expect(result.once).toBe('ext-once')
  })

  it('u07: merges aria-describedby across [attrs, SDK, extend] in stable deduplicated order', () => {
    const { handle } = createMockHandle(() => ({
      'aria-describedby': 'b c',
    }))

    const bindings = useSlot(handle, 'root', () => ({
      attrs: { 'aria-describedby': 'a b' },
      extend: { 'aria-describedby': 'c d' },
    }))

    expect(bindings.value['aria-describedby']).toBe('a b c d')
  })

  it('u08: does not restore SDK-omitted ARIA keys, skips empty merged ARIA, and leaves non-space ARIA (aria-label) intact', () => {
    const { handle } = createMockHandle(() => ({
      // SDK intentionally omitted `aria-labelledby` (e.g. yieldToAuthor dropped it)
      'aria-describedby': 'sdk-desc',
    }))

    const bindings = useSlot(handle, 'root', () => ({
      attrs: {
        'aria-labelledby': 'user-lbl',
        'aria-label': '  Two   Words  ',
      },
      extend: {
        'aria-describedby': '   ',
        'aria-controls': '   ',
        'aria-label': 'Close   Dialog',
      },
    }))

    const result = bindings.value
    // SDK omitted `aria-labelledby` -> Boundary 1 must not restore it
    expect(result['aria-labelledby']).toBeUndefined()
    // Whitespace-only extend neither clobbers existing `aria-describedby` nor creates empty `aria-controls`
    expect(result['aria-describedby']).toBe('sdk-desc')
    expect('aria-controls' in result).toBe(false)
    // Non-space-delimited text ARIA (`aria-label`) is overwritten verbatim, never whitespace-split
    expect(result['aria-label']).toBe('Close   Dialog')
  })

  it('u09: skips only undefined in post-slot scalar extend while preserving false, 0, empty string, and null', () => {
    const { handle } = createMockHandle(() => ({
      'data-keep': 'sdk-keep',
      'data-bool': 'old',
      'data-num': 'old',
      'data-empty': 'old',
      'data-null': 'old',
    }))

    const bindings = useSlot(handle, 'root', () => ({
      extend: {
        'data-keep': undefined,
        'data-absent': undefined,
        'data-bool': false,
        'data-num': 0,
        'data-empty': '',
        'data-null': null,
      },
    }))

    const result = bindings.value
    expect(result['data-keep']).toBe('sdk-keep')
    expect('data-absent' in result).toBe(false)
    expect(result['data-bool']).toBe(false)
    expect(result['data-num']).toBe(0)
    expect(result['data-empty']).toBe('')
    expect(result['data-null']).toBeNull()
  })

  it('documents P0 3.1 ref overwrite convention: extend.ref takes precedence over manual attrs.ref', () => {
    const { handle, slot } = createMockHandle((_name, _props, user) => ({ ...user }))
    const attrsRef = vi.fn()
    const extendRef = vi.fn()

    const bindings = useSlot(handle, 'root', () => ({
      attrs: { ref: attrsRef },
      extend: { ref: extendRef },
    }))

    void bindings.value
    expect(slot.mock.calls[0]![2]?.ref).toBe(extendRef)
  })

  it('u10: merges ordered extend arrays cleanly across layers (stable ref chaining, class/style/listeners, space-ARIA, and scalar precedence)', () => {
    const { handle, slot } = createMockHandle((_name, _props, user) => ({
      ...user,
      'data-slot': 'button',
      'aria-describedby': 'sdk-desc',
    }))
    const baseRef = vi.fn()
    const hostRef = vi.fn()
    const userClick = vi.fn()
    const baseClick = vi.fn()
    const hostClick = vi.fn()
    const tick = ref(0)

    const bindings = useSlot(handle, 'root', () => ({
      attrs: {
        'class': 'user-cls',
        'aria-describedby': 'user-desc',
        'onClick': userClick,
      },
      extend: [
        {
          'ref': baseRef,
          'class': 'base-cls',
          'data-layer': 'base',
          'data-tick': String(tick.value),
          'aria-describedby': 'base-desc',
          'onClick': baseClick,
        },
        undefined,
        {
          'ref': hostRef,
          'class': 'host-cls',
          'data-slot': 'alert-close',
          'data-layer': 'host',
          'data-keep': undefined,
          'aria-describedby': 'host-desc',
          'onClick': hostClick,
        },
      ],
    }))

    const first = bindings.value
    const firstRef = slot.mock.calls[0]![2]?.ref as (el: unknown) => void
    expect(typeof firstRef).toBe('function')
    expect(first['data-slot']).toBe('alert-close')
    expect(first['data-layer']).toBe('host')
    expect(first['aria-describedby']).toBe('user-desc sdk-desc base-desc host-desc')
    expect(slot.mock.calls[0]![2]?.onClick).toEqual([userClick, baseClick, hostClick])
    expect(slot.mock.calls[0]![2]?.class).toEqual([
      ['user-cls', 'base-cls'],
      'host-cls',
    ])

    // Chained ref invokes both baseRef and hostRef in order
    const dummyEl = { tag: 'button' }
    firstRef(dummyEl)
    expect(baseRef).toHaveBeenCalledWith(dummyEl)
    expect(hostRef).toHaveBeenCalledWith(dummyEl)

    // Unrelated reactive update preserves the exact cached merged ref callback identity
    tick.value = 1
    void bindings.value
    const secondRef = slot.mock.calls[1]![2]?.ref
    expect(secondRef).toBe(firstRef)
  })
})

describe('useSlot — integration acceptance (I01–I04)', () => {
  it('i01: tracks empty Vue 3.5 useAttrs() across 0 -> N -> M -> 0 transitions (DOM props & listeners)', async () => {
    const { createApp, root } = createMockHost()
    const dynAttrs = ref<Record<string, unknown>>({})
    const clickLog: string[] = []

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
    expect(el.props.onMouseenter).toBeUndefined()

    // 0 -> N: attributes and listener appear without any other reactive dep changing
    const onEnter = () => clickLog.push('enter-1')
    dynAttrs.value = {
      'data-testid': 'btn',
      'aria-label': 'Save',
      'id': 'save-1',
      'onMouseenter': onEnter,
    }
    await nextTick()
    expect(el.props['data-testid']).toBe('btn')
    expect(el.props['aria-label']).toBe('Save')
    expect(el.props.id).toBe('save-1')
    expect(el.props.onMouseenter).toBe(onEnter)
    ;(el.props.onMouseenter as () => void)()
    expect(clickLog).toEqual(['enter-1'])

    // N -> M: attribute & listener update cleanly
    const onEnter2 = () => clickLog.push('enter-2')
    dynAttrs.value = {
      'data-testid': 'btn-2',
      'aria-label': 'Saved',
      'id': 'save-2',
      'onMouseenter': onEnter2,
    }
    await nextTick()
    expect(el.props['data-testid']).toBe('btn-2')
    expect(el.props['aria-label']).toBe('Saved')
    expect(el.props.id).toBe('save-2')
    expect(el.props.onMouseenter).toBe(onEnter2)

    // N -> 0: all consumer attrs & listeners are cleanly removed
    dynAttrs.value = {}
    await nextTick()
    expect(el.props['data-testid']).toBeUndefined()
    expect(el.props['aria-label']).toBeUndefined()
    expect(el.props.onMouseenter).toBeUndefined()
  })

  it('i02: runs user, extend, and SDK listeners in order and skips SDK action on preventDefault()', async () => {
    const { createApp, root } = createMockHost()
    const log: string[] = []
    let cancelInUser = false
    let cancelInExtend = false
    let rawBindings: Record<string, unknown> = {}

    const extendClick = (event: { defaultPrevented: boolean, preventDefault: () => void }) => {
      log.push(`extend(prevented=${event.defaultPrevented})`)
      if (cancelInExtend)
        event.preventDefault()
    }

    const Host = defineComponent({
      inheritAttrs: false,
      setup() {
        const attrs = useAttrs()
        const handle = usePrimitive(buttonPrimitive, () => ({
          type: 'button' as const,
          action() {
            log.push('sdk')
          },
        }))
        const bindings = useSlot(handle, 'root', () => ({
          attrs,
          extend: {
            onClick: extendClick,
          },
        }))
        return () => {
          rawBindings = bindings.value
          return h('button', bindings.value, 'Run')
        }
      },
    })

    const App = defineComponent({
      setup() {
        return () => h(Host, {
          onClick: [
            (event: { defaultPrevented: boolean, preventDefault: () => void }) => {
              log.push('user-1')
              if (cancelInUser)
                event.preventDefault()
            },
            () => {
              log.push('user-2')
            },
          ],
        })
      },
    })

    createApp(App).mount(root)
    await nextTick()

    const fireClick = () => {
      const ev = {
        defaultPrevented: false,
        preventDefault() {
          ev.defaultPrevented = true
        },
      }
      ;(rawBindings.onClick as (event: typeof ev) => void)(ev)
    }

    // Normal path: user-1 -> user-2 -> extend -> sdk
    fireClick()
    expect(log).toEqual([
      'user-1',
      'user-2',
      'extend(prevented=false)',
      'sdk',
    ])

    // User calls preventDefault(): locked @ui-sdk/vue 0.1.0-beta.26 skips built-in action
    log.length = 0
    cancelInUser = true
    fireClick()
    expect(log).toEqual(['user-1', 'user-2', 'extend(prevented=true)'])

    // Extend calls preventDefault() (e.g. IME guard): blocks built-in SDK action before it fires
    log.length = 0
    cancelInUser = false
    cancelInExtend = true
    fireClick()
    expect(log).toEqual(['user-1', 'user-2', 'extend(prevented=false)'])
  })

  it('i03: mounts extend.ref + SDK ref, preserves callback identity across unrelated updates, and cleans up with null on unmount', async () => {
    const { createApp, root } = createMockHost()
    const mounted = ref(true)
    const tick = ref(0)
    const compRef = ref<{ el: MockElement | null, focus: () => void } | null>(null)
    const observedRefs: unknown[] = []
    const refCalls: unknown[] = []

    const Host = defineComponent({
      inheritAttrs: false,
      props: { tick: Number },
      setup(props, { expose }) {
        const attrs = useAttrs()
        const [el, setEl] = useElementRef<HTMLElement>()
        const trackedSetEl = (node: Parameters<typeof setEl>[0]) => {
          refCalls.push(node)
          setEl(node)
        }
        const handle = usePrimitive(buttonPrimitive, () => ({ type: 'button' as const }))
        const bindings = useSlot(handle, 'root', () => ({
          attrs,
          extend: {
            'ref': trackedSetEl,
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
        return () => mounted.value
          ? h(Host, { ref: compRef, tick: tick.value })
          : null
      },
    })

    createApp(App).mount(root)
    await nextTick()
    await nextTick()

    const el = root.children[0] as MockElement
    expect(compRef.value).toBeTruthy()
    expect(Object.is(compRef.value?.el, el)).toBe(true)
    expect(refCalls.length).toBeGreaterThanOrEqual(1)
    expect(Object.is(refCalls[0], el)).toBe(true)

    compRef.value?.focus()
    expect(el.focused).toBe(true)

    // Unrelated update preserves exact combined ref callback identity (zero null teardown/rebind churn)
    tick.value = 1
    await nextTick()
    expect(observedRefs.length).toBeGreaterThanOrEqual(2)
    expect(observedRefs[observedRefs.length - 1]).toBe(observedRefs[0])
    expect(refCalls.every(node => Object.is(node, el))).toBe(true)

    // Unmount cleans up with null
    mounted.value = false
    await nextTick()
    expect(refCalls[refCalls.length - 1]).toBeNull()
  })

  it('i04: keeps DOM ARIA references valid with zero stale IDs when label and description IDs update via @ui-sdk takeOwnId + followId', async () => {
    const observers = new Map<MockElement, Array<(records: Array<{ attributeName: string, target: MockElement }>) => void>>()
    class MockMutationObserver {
      private cb: (records: Array<{ attributeName: string, target: MockElement }>) => void
      private target: MockElement | null = null
      constructor(cb: (records: Array<{ attributeName: string, target: MockElement }>) => void) {
        this.cb = cb
      }

      observe(target: MockElement) {
        this.target = target
        const list = observers.get(target) ?? []
        list.push(this.cb)
        observers.set(target, list)
      }

      disconnect() {
        if (!this.target)
          return
        const list = observers.get(this.target)
        if (list) {
          const i = list.indexOf(this.cb)
          if (i !== -1)
            list.splice(i, 1)
        }
        this.target = null
      }
    }

    vi.stubGlobal('MutationObserver', MockMutationObserver)
    try {
      const labelledCardPrimitive = definePrimitive({
        name: 'labelled-card',
        options: {},
        state: () => ({}),
        sync: () => ({}),
        api: () => ({}),
        slots: slot => ({
          title: slot({
            props: { id: 'id' },
            attrs: (_state, { id }) => ({ id: `${id}-title` }),
          }),
          description: slot({
            props: { id: 'id' },
            attrs: (_state, { id }) => ({ id: `${id}-desc` }),
          }),
          root: slot({
            role: 'region',
            attrs: (_state, { id }) => ({
              'aria-labelledby': `${id}-title`,
              'aria-describedby': `${id}-desc`,
            }),
          }),
        }),
      })

      const { createApp } = createRenderer<MockNode, MockElement>({
        patchProp(el, key, prev, next) {
          if (next == null)
            delete el.props[key]
          else
            el.props[key] = next
          if (key === 'id' && prev !== next) {
            for (const cb of observers.get(el) ?? []) {
              cb([
                { attributeName: 'id', target: el },
              ])
            }
          }
        },
        insert(child, parent) {
          child.parent = parent
          parent.children.push(child)
        },
        remove(child) {
          if (!child.parent)
            return
          const idx = child.parent.children.indexOf(child)
          if (idx !== -1)
            child.parent.children.splice(idx, 1)
          child.parent = null
        },
        createElement(tag): MockElement {
          return {
            nodeType: 1,
            tag,
            tagName: tag.toUpperCase(),
            localName: tag.toLowerCase(),
            get id() {
              return typeof this.props.id === 'string'
                ? this.props.id
                : ''
            },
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
        setText() {},
        setElementText() {},
        parentNode(node) {
          return node.parent
        },
        nextSibling() {
          return null
        },
      })

      const root: MockElement = {
        nodeType: 1,
        tag: 'root',
        tagName: 'ROOT',
        localName: 'root',
        get id() {
          return ''
        },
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

      const titleId = ref<string | undefined>('title-v1')
      const descId = ref<string | undefined>('desc-v1')
      const extraHintId = ref('extra-hint')

      const CardDemo = defineComponent({
        inheritAttrs: false,
        setup() {
          const card = usePrimitive(labelledCardPrimitive, () => ({}))
          const titleBindings = useSlot(card, 'title', () => ({
            attrs: { id: titleId.value },
          }))
          const descBindings = useSlot(card, 'description', () => ({
            attrs: { id: descId.value },
          }))
          const rootBindings = useSlot(card, 'root', () => ({
            attrs: { 'aria-describedby': extraHintId.value },
          }))

          return () => {
            const titleProps = titleBindings.value
            const descProps = descBindings.value
            const rootProps = rootBindings.value
            return h('section', rootProps, [
              h('h2', titleProps, 'Heading'),
              h('p', descProps, 'Summary'),
              h('p', { id: extraHintId.value }, 'Extra hint'),
            ])
          }
        },
      })

      createApp(CardDemo).mount(root)
      await nextTick()
      await nextTick()

      const sectionEl = root.children[0] as MockElement
      const getIds = () => {
        const titleEl = sectionEl.children[0] as MockElement
        const descEl = sectionEl.children[1] as MockElement
        const extraEl = sectionEl.children[2] as MockElement
        const existingIds = new Set(
          [titleEl, descEl, extraEl]
            .map(node => node.props.id)
            .filter((id): id is string => typeof id === 'string'),
        )
        return {
          titleEl,
          descEl,
          extraEl,
          existingIds,
        }
      }

      const assertAllAriaTargetsExist = () => {
        const { titleEl, descEl, existingIds } = getIds()
        const labelledBy = String(sectionEl.props['aria-labelledby'] ?? '').trim().split(/\s+/).filter(Boolean)
        const describedBy = String(sectionEl.props['aria-describedby'] ?? '').trim().split(/\s+/).filter(Boolean)
        expect(labelledBy).toEqual([titleEl.props.id])
        expect(describedBy).toContain(descEl.props.id)
        expect(describedBy).toContain(extraHintId.value)
        for (const id of [
          ...labelledBy,
          ...describedBy,
        ])
          expect(existingIds.has(id)).toBe(true)
      }

      // Initial custom IDs
      assertAllAriaTargetsExist()

      // Dynamic ID update -> followId updates aliases with zero stale IDs in DOM
      titleId.value = 'title-v2'
      descId.value = 'desc-v2'
      await nextTick()
      await nextTick()

      assertAllAriaTargetsExist()
      expect(String(sectionEl.props['aria-labelledby'])).not.toContain('title-v1')
      expect(String(sectionEl.props['aria-describedby'])).not.toContain('desc-v1')

      // Clearing custom IDs restores SDK-generated IDs with zero stale references
      titleId.value = undefined
      descId.value = undefined
      await nextTick()
      await nextTick()

      assertAllAriaTargetsExist()
      expect(String(sectionEl.props['aria-labelledby'])).not.toContain('title-v2')
      expect(String(sectionEl.props['aria-describedby'])).not.toContain('desc-v2')
    }
    finally {
      vi.unstubAllGlobals()
    }
  })

  it('merges class/style across attrs + extend + SDK, supports minimal SSR, and enforces callback-only extend.ref at compile time', async () => {
    const { createApp, root } = createMockHost()

    const Host = defineComponent({
      inheritAttrs: false,
      setup() {
        const attrs = useAttrs()
        const handle = usePrimitive(demoPrimitive, () => ({ active: false }))
        const bindings = useSlot(handle, 'root', () => ({
          attrs,
          extend: {
            class: 'ext-cls',
            style: { '--ext-gap': '8px', 'color': 'blue' },
          },
        }))
        return () => h('div', bindings.value)
      },
    })

    const App = defineComponent({
      setup() {
        return () => h(Host, {
          class: [
            'user-a',
            { 'user-b': true },
          ],
          style: 'margin: 4px; color: red',
        })
      },
    })

    createApp(App).mount(root)
    await nextTick()

    const el = root.children[0] as MockElement
    expect(el.props.class).toBe('user-a user-b ext-cls sdk-cls')
    expect(el.props.style).toEqual({
      'margin': '4px',
      'color': 'blue',
      '--ext-gap': '8px',
      'position': 'absolute',
      'top': '10px',
    })

    const ssrHtml = await renderToString(h(App))
    expect(ssrHtml).toContain('role="region"')
    expect(ssrHtml).toContain('user-a user-b ext-cls sdk-cls')

    // Compile-time check: Vue Ref object rejected on extend.ref
    const _typeCheck = (handle: ReturnType<typeof usePrimitive<typeof buttonPrimitive>>) => {
      const badRef = ref<HTMLElement | null>(null)
      useSlot(
        handle,
        'root',
        // @ts-expect-error `@ui-sdk/vue` `bothRefs` only accepts callback refs, not Vue `Ref` objects
        () => ({
          extend: {
            ref: badRef,
          },
        }),
      )
    }
    expect(typeof _typeCheck).toBe('function')
  })
})
