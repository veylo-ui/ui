import type { SwitchChangeDetails, SwitchExpose } from '../switch.types'
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/vue/field'
import { describe, expect, it, vi } from 'vitest'
import { createRenderer, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { switchVariants } from '../switch.variants'
import Switch from '../Switch.vue'

interface MockDocument {
  defaultView: Record<string, unknown>
  addEventListener: (type: string, listener: (event: unknown) => void, capture?: boolean) => void
  removeEventListener: (type: string, listener: (event: unknown) => void, capture?: boolean) => void
  dispatchReset: (form: MockElement) => void
}

interface MockElement {
  nodeType: 1
  tag: string
  tagName: string
  localName: string
  ownerDocument: MockDocument
  form?: MockElement | null
  props: Record<string, unknown>
  children: MockNode[]
  parent: MockElement | null
  focused: boolean
  checked?: boolean
  defaultChecked?: boolean
  matches: () => false
  closest: (selector: string) => MockElement | null
  addEventListener: () => void
  removeEventListener: () => void
  dispatchEvent: () => true
  getAttribute: (key: string) => unknown
  hasAttribute: (key: string) => boolean
  focus: () => void
  blur: () => void
}

type MockNode = MockElement | { nodeType: 3 | 8, text: string, parent: MockElement | null }

function createMockHost() {
  const resetListeners = new Set<(event: unknown) => void>()
  const ownerDocument: MockDocument = {
    defaultView: {},
    addEventListener(type, listener) {
      if (type === 'reset')
        resetListeners.add(listener)
    },
    removeEventListener(type, listener) {
      if (type === 'reset')
        resetListeners.delete(listener)
    },
    dispatchReset(form) {
      for (const listener of resetListeners)
        listener({ target: form, defaultPrevented: false })
    },
  }

  const { createApp } = createRenderer<MockNode, MockElement>({
    patchProp(el, key, _prev, next) {
      if (next == null)
        delete el.props[key]
      else
        el.props[key] = next
      if (key === 'checked' && typeof next === 'boolean')
        el.checked = next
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
        ownerDocument,
        props: {},
        children: [],
        parent: null,
        focused: false,
        matches: () => false,
        closest(selector) {
          let cur = this.parent
          while (cur) {
            if (cur.tag === selector)
              return cur
            cur = cur.parent
          }
          return null
        },
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent: () => true,
        getAttribute(key) {
          return this.props[key] ?? null
        },
        hasAttribute(key) {
          return key in this.props
        },
        focus() {
          this.focused = true
        },
        blur() {
          this.focused = false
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
    ownerDocument,
    props: {},
    children: [],
    parent: null,
    focused: false,
    matches: () => false,
    closest: () => null,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true,
    getAttribute() {
      return null
    },
    hasAttribute() {
      return false
    },
    focus() {},
    blur() {},
  }

  return { createApp, root, ownerDocument }
}

function fireClick(el: MockElement) {
  const ev = {
    defaultPrevented: false,
    preventDefault() {
      ev.defaultPrevented = true
    },
  }
  const handler = el.props.onClick as ((event: typeof ev) => void) | Array<(event: typeof ev) => void> | undefined
  if (Array.isArray(handler)) {
    for (const fn of handler)
      fn(ev)
  }
  else {
    handler?.(ev)
  }
}

describe('switchVariants', () => {
  it('outputs size BEM classes and leaves color omitted by default', () => {
    expect(switchVariants()).toBe('switch switch--md')
    expect(switchVariants({ size: 'sm' })).toBe('switch switch--sm')
    expect(switchVariants({ size: 'lg', color: 'success' })).toBe('switch switch--lg switch--success')
  })
})

describe('switch.vue (SSR, Slots, Field integration & Dev diagnostics)', () => {
  it('renders switch button, thumb, hidden native checkbox input, and respects defaultValue under SSR', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              Switch,
              {
                'size': 'lg',
                'color': 'success',
                'defaultValue': true,
                'name': 'notifications',
                'value': 'enabled',
                'aria-label': 'Enable notifications',
                'class': 'custom-switch',
              },
              {
                thumb: ({ state }: { state: { checked: boolean } }) =>
                  h('span', {
                    'data-thumb-checked': String(state.checked),
                  }, state.checked ? 'ON' : 'OFF'),
              },
            )
          },
        }),
      ),
    )

    expect(html).toContain('role="switch"')
    expect(html).toContain('aria-checked="true"')
    expect(html).toContain('aria-label="Enable notifications"')
    expect(html).toContain('data-slot="switch"')
    expect(html).toContain('data-checked')
    expect(html).toContain('switch switch--lg switch--success custom-switch')
    expect(html).toContain('class="switch__thumb"')
    expect(html).toContain('data-slot="switch-thumb"')
    expect(html).toContain('data-thumb-checked="true"')
    expect(html).toContain('type="checkbox"')
    expect(html).toContain('name="notifications"')
    expect(html).toContain('value="enabled"')
  })

  it('wires automatically to ancestor @ui-sdk/vue/field (id, aria-labelledby, aria-describedby, data-invalid, disabled, name)', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              Field,
              { name: 'two-factor', invalid: true, disabled: true },
              {
                default: () => [
                  h(FieldLabel, null, {
                    default: () => 'Two-factor auth',
                  }),
                  h(FieldDescription, null, {
                    default: () => 'Required for admins.',
                  }),
                  h(Switch),
                ],
              },
            )
          },
        }),
      ),
    )

    expect(html).toContain('data-slot="switch"')
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('data-invalid')
    expect(html).toContain('data-disabled')
    expect(html).toContain('aria-describedby=')
    expect(html).toContain('name="two-factor"')
  })

  it('supports polymorphic #render and emits dev warnings on invalid enums', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              Switch,
              { size: 'xl' as any, color: 'info' as any, defaultValue: true },
              {
                render: ({ props, state, children }: { props: Record<string, unknown>, state: { checked: boolean }, children: unknown }) =>
                  h('div', {
                    ...props,
                    'data-rendered-checked': String(state.checked),
                  }, [
                    h(children as any),
                  ]),
              },
            )
          },
        }),
      ),
    )

    expect(html).toContain('<div ')
    expect(html).toContain('data-slot="switch"')
    expect(html).toContain('data-rendered-checked="true"')
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[Veylo UI][Switch]'))
    warnSpy.mockRestore()
  })
})

describe('switch.vue (live reactive mount: v-model, tri-state uncontrolled, cancel, readonly/disabled & attrs)', () => {
  it('stays genuinely uncontrolled when modelValue is omitted (tri-state undefined guard) and supports @change details.cancel()', async () => {
    const { createApp, root } = createMockHost()
    const changes: Array<{ value: boolean, reason: string }> = []
    let blockNext = false

    createApp(defineComponent({
      render: () => h(Switch, {
        'defaultValue': false,
        'aria-label': 'Airplane mode',
        'onChange': function (value: boolean, details: SwitchChangeDetails) {
          changes.push({ value, reason: details.reason })
          if (blockNext)
            details.cancel()
        },
      }),
    })).mount(root)
    await nextTick()
    await nextTick()

    const btn = root.children.find((n): n is MockElement => n.nodeType === 1 && n.tag === 'button')!
    expect(btn.props['aria-checked']).toBe('false')
    expect(btn.props['data-unchecked']).toBe('')
    expect(btn.props['data-checked']).toBeUndefined()

    // Click toggles uncontrolled state from false -> true
    fireClick(btn)
    await nextTick()
    expect(btn.props['aria-checked']).toBe('true')
    expect(btn.props['data-checked']).toBe('')
    expect(changes).toEqual([
      { value: true, reason: 'press' },
    ])

    // Canceling inside @change keeps current checked state (true)
    blockNext = true
    fireClick(btn)
    await nextTick()
    expect(btn.props['aria-checked']).toBe('true')
    expect(btn.props['data-checked']).toBe('')
    expect(changes).toEqual([
      { value: true, reason: 'press' },
      { value: false, reason: 'press' },
    ])

    // Allowing change toggles back to false
    blockNext = false
    fireClick(btn)
    await nextTick()
    expect(btn.props['aria-checked']).toBe('false')
    expect(btn.props['data-unchecked']).toBe('')
  })

  it('respects controlled v-model unidirectional flow, readonly/disabled guards, dynamic attrs 0->N->0, and SwitchExpose focus/blur', async () => {
    const { createApp, root } = createMockHost()
    const model = ref(false)
    const acceptUpdate = ref(false)
    const readonly = ref(false)
    const disabled = ref(false)
    const dynAttrs = ref<Record<string, unknown>>({})
    const switchRef = ref<SwitchExpose | null>(null)
    const emittedUpdates: boolean[] = []

    createApp(defineComponent({
      render: () => h(Switch, {
        'ref': switchRef,
        'modelValue': model.value,
        'readonly': readonly.value,
        'disabled': disabled.value,
        'onUpdate:modelValue': function (next: boolean) {
          emittedUpdates.push(next)
          if (acceptUpdate.value)
            model.value = next
        },
        ...dynAttrs.value,
      }),
    })).mount(root)
    await nextTick()
    await nextTick()

    const btn = root.children.find((n): n is MockElement => n.nodeType === 1 && n.tag === 'button')!
    expect(btn.props['aria-checked']).toBe('false')

    // Controlled rejection: parent declines update -> switch stays false (unidirectional data flow)
    fireClick(btn)
    await nextTick()
    expect(emittedUpdates).toEqual([true])
    expect(btn.props['aria-checked']).toBe('false')

    // Controlled acceptance: parent updates modelValue -> switch reflects true
    acceptUpdate.value = true
    fireClick(btn)
    await nextTick()
    expect(model.value).toBe(true)
    expect(btn.props['aria-checked']).toBe('true')

    // Readonly blocks user toggles while keeping control interactive/focusable
    readonly.value = true
    await nextTick()
    expect(btn.props['data-readonly']).toBe('')
    fireClick(btn)
    await nextTick()
    expect(model.value).toBe(true)

    // Disabled blocks user toggles and applies data-disabled
    readonly.value = false
    disabled.value = true
    await nextTick()
    expect(btn.props['data-disabled']).toBe('')
    fireClick(btn)
    await nextTick()
    expect(model.value).toBe(true)

    // SwitchExpose focus / blur drives the underlying switch button
    switchRef.value?.focus()
    expect(btn.focused).toBe(true)
    switchRef.value?.blur()
    expect(btn.focused).toBe(false)

    // 0 -> N -> 0 dynamic fallthrough attrs update cleanly on button
    dynAttrs.value = { 'data-testid': 'sw', 'aria-label': 'Dark mode', 'class': 'extra-sw' }
    await nextTick()
    expect(btn.props['data-testid']).toBe('sw')
    expect(btn.props['aria-label']).toBe('Dark mode')
    expect(btn.props.class).toBe('switch switch--md extra-sw')

    dynAttrs.value = {}
    await nextTick()
    expect(btn.props['data-testid']).toBeUndefined()
    expect(btn.props['aria-label']).toBeUndefined()
    expect(btn.props.class).toBe('switch switch--md')
  })
})
