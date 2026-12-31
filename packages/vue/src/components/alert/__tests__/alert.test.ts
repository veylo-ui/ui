import type { HTMLAttributes } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { createRenderer, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import ButtonGroup from '../../button-group/ButtonGroup.vue'
import { ALERT_VARIANTS } from '../alert.constants'
import { alertVariants } from '../alert.variants'
import Alert from '../Alert.vue'
import AlertAction from '../AlertAction.vue'
import AlertClose from '../AlertClose.vue'
import AlertDescription from '../AlertDescription.vue'
import AlertIndicator from '../AlertIndicator.vue'
import AlertRoot from '../AlertRoot.vue'
import AlertTitle from '../AlertTitle.vue'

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
  blur: () => void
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
    blur() {},
  }

  return { createApp, root }
}

describe('alertVariants & ALERT_VARIANTS', () => {
  it('outputs multi-slot BEM classes (without AlertContent wrapper), exports ALERT_VARIANTS, and leaves color omitted by default', () => {
    expect(ALERT_VARIANTS).toEqual(['primary', 'soft', 'outline'])
    const def = alertVariants()
    expect(def.root()).toBe('alert alert--primary')
    expect(def.indicator()).toBe('alert__indicator')
    expect(def.title()).toBe('alert__title')
    expect(def.description()).toBe('alert__description')
    expect(def.action()).toBe('alert__action')
    expect(def.close()).toBe('alert__close')

    expect(alertVariants({ variant: 'soft', color: 'danger' }).root()).toBe(
      'alert alert--soft alert--danger',
    )
    expect(alertVariants({ variant: 'outline', color: 'success' }).root()).toBe(
      'alert alert--outline alert--success',
    )
  })
})

describe('alert / AlertRoot peer dual-track SSR & strict context', () => {
  it('renders convenient <Alert> directly as a flat peer root with slotClasses, outer class fallthrough, and assertive role', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              Alert,
              {
                variant: 'soft',
                color: 'danger',
                title: 'Upload failed',
                description: 'File exceeds the 10MB limit.',
                closable: true,
                class: 'outer-banner',
                slotClasses: {
                  root: 'slot-root',
                  indicator: 'slot-indicator',
                  title: 'slot-title',
                  description: 'slot-desc',
                  action: 'slot-action',
                  close: 'slot-close',
                },
              },
              {
                action: () => h('span', 'Retry'),
              },
            )
          },
        }),
      ),
    )

    // Root uses assertive role="alert" for danger, merges BEM + slotClasses.root + outer class
    expect(html).toContain('role="alert"')
    expect(html).toContain('data-slot="alert"')
    expect(html).toContain('alert alert--soft alert--danger slot-root outer-banner')
    // No redundant AlertContent wrapper
    expect(html).not.toContain('alert-content')
    // All subparts receive both their BEM class and slotClasses override
    expect(html).toContain('data-slot="alert-indicator"')
    expect(html).toContain('alert__indicator slot-indicator')
    expect(html).toContain('data-slot="alert-default-icon"')
    expect(html).toContain('data-slot="alert-title"')
    expect(html).toContain('alert__title slot-title')
    expect(html).toContain('Upload failed')
    expect(html).toContain('data-slot="alert-description"')
    expect(html).toContain('alert__description slot-desc')
    expect(html).toContain('File exceeds the 10MB limit.')
    expect(html).toContain('data-slot="alert-action"')
    expect(html).toContain('alert__action slot-action')
    // Headless AlertClose uses `data-slot="alert-close"` (NOT `data-slot="button"`) & default aria-label
    expect(html).toContain('data-slot="alert-close"')
    expect(html).not.toContain('data-slot="button"')
    expect(html).toContain('alert__close slot-close')
    expect(html).toContain('aria-label="Close"')
    expect(html).toContain('data-slot="alert-close-icon"')
  })

  it('gives named & default slots 100% precedence over shortcut props and honors showIndicator', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h('div', [
              h(
                Alert,
                {
                  color: 'success',
                  title: 'Ignored prop title',
                  description: 'Ignored prop description',
                  closable: true,
                },
                {
                  indicator: () => h('span', { class: 'custom-icon' }, '!'),
                  title: () => 'Slot title wins',
                  default: () => 'Default slot wins',
                  close: () => 'Dismiss',
                },
              ),
              h(
                Alert,
                { color: 'accent', showIndicator: false },
                {
                  default: () => 'Default slot only',
                },
              ),
            ])
          },
        }),
      ),
    )

    expect(html).toContain('role="status"')
    expect(html).toContain('custom-icon')
    expect(html).toContain('Slot title wins')
    expect(html).not.toContain('Ignored prop title')
    expect(html).toContain('Default slot wins')
    expect(html).not.toContain('Ignored prop description')
    expect(html).toContain('Dismiss')
    expect(html).toContain('Default slot only')
    // Only the first Alert rendered an indicator (second has showIndicator: false)
    expect(html.match(/data-slot="alert-indicator"/g)?.length).toBe(1)
  })

  it('produces identical DOM classes between convenient <Alert> slotClasses and compound <AlertRoot> subparts across all Vue class formats', async () => {
    const extractSlotClasses = (html: string) => {
      const map: Record<string, string> = {}
      const tagRe = /<(?:div|p|button)\b([^>]*)>/g
      for (const match of html.matchAll(tagRe)) {
        const raw = match[1] ?? ''
        const slot = raw.match(/data-slot="([^"]+)"/)?.[1]
        const cls = raw.match(/class="([^"]+)"/)?.[1] ?? ''
        if (slot)
          map[slot] = cls
      }
      return map
    }

    const formats: HTMLAttributes['class'][] = [
      'u-a u-b',
      ['u-a', 'u-b'],
      { 'u-a': true, 'u-off': false, 'u-b': true },
      [
        'u-a',
        [
          { 'u-b': true, 'u-off': false },
          null,
          undefined,
          false,
        ],
      ],
      [
        '',
        false,
        null,
        undefined,
        { 'u-off': false },
      ],
    ]

    for (const cls of formats) {
      const convenientHtml = await renderToString(
        createSSRApp(
          defineComponent({
            render: () => h(
              Alert,
              {
                variant: 'soft',
                color: 'warning',
                title: 'T',
                description: 'D',
                closable: true,
                slotClasses: {
                  root: cls,
                  indicator: cls,
                  title: cls,
                  description: cls,
                  action: cls,
                  close: cls,
                },
              },
              {
                action: () => h('span', 'Act'),
              },
            ),
          }),
        ),
      )

      const compoundHtml = await renderToString(
        createSSRApp(
          defineComponent({
            render: () => h(
              AlertRoot,
              { variant: 'soft', color: 'warning', class: cls },
              {
                default: () => [
                  h(AlertIndicator, { class: cls }),
                  h(AlertTitle, { class: cls }, {
                    default: () => 'T',
                  }),
                  h(AlertDescription, { class: cls }, {
                    default: () => 'D',
                  }),
                  h(AlertAction, { class: cls }, {
                    default: () => h('span', 'Act'),
                  }),
                  h(AlertClose, { class: cls }),
                ],
              },
            ),
          }),
        ),
      )

      expect(extractSlotClasses(convenientHtml)).toEqual(extractSlotClasses(compoundHtml))
    }

    // Root outer class === slotClasses.root === compound AlertRoot class, and outer class wins last when combined
    const [outerHtml, slotHtml, compHtml, bothHtml] = await Promise.all([
      renderToString(createSSRApp(() => h(Alert, {
        class: [
          'outer-a',
          { 'outer-b': true },
        ],
        title: 'T',
      }))),
      renderToString(createSSRApp(() => h(Alert, {
        slotClasses: {
          root: [
            'outer-a',
            { 'outer-b': true },
          ],
        },
        title: 'T',
      }))),
      renderToString(createSSRApp(() => h(AlertRoot, {
        class: [
          'outer-a',
          { 'outer-b': true },
        ],
      }, {
        default: () => h(AlertTitle, null, {
          default: () => 'T',
        }),
      }))),
      renderToString(createSSRApp(() => h(Alert, {
        class: 'outer-win',
        slotClasses: { root: 'slot-root' },
        title: 'T',
      }))),
    ])

    expect(extractSlotClasses(outerHtml).alert).toBe('alert alert--primary outer-a outer-b')
    expect(extractSlotClasses(slotHtml).alert).toBe(extractSlotClasses(outerHtml).alert)
    expect(extractSlotClasses(compHtml).alert).toBe(extractSlotClasses(outerHtml).alert)
    expect(extractSlotClasses(bothHtml).alert).toBe('alert alert--primary slot-root outer-win')
  })

  it('renders compound <AlertRoot> flatly with AlertAction and isolates AlertClose from outer ButtonGroupContext', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            // Even when placed inside a disabled ButtonGroup, AlertClose MUST NOT inherit ButtonGroupContext
            return h(ButtonGroup, { size: 'lg', variant: 'outline', disabled: true }, {
              default: () => h(AlertRoot, { variant: 'outline', color: 'warning' }, {
                default: () => [
                  h(AlertIndicator),
                  h(AlertTitle, { class: 'my-title' }, {
                    default: () => 'Heads up',
                  }),
                  h(AlertDescription, null, {
                    default: () => 'Check your configuration.',
                  }),
                  h(AlertAction, null, {
                    default: () => h('span', 'Fix'),
                  }),
                  h(AlertClose, { 'aria-label': 'Dismiss warning' }),
                ],
              }),
            })
          },
        }),
      ),
    )

    expect(html).toContain('role="alert"')
    expect(html).toContain('alert alert--outline alert--warning')
    expect(html).toContain('alert__title my-title')
    expect(html).toContain('data-slot="alert-action"')
    expect(html).toContain('aria-label="Dismiss warning"')
    // AlertClose keeps its own `.alert__close` class and is NOT disabled by outer ButtonGroup
    expect(html).toContain('class="alert__close"')
    expect(html).not.toContain('button--lg')
    expect(html).not.toContain('button--outline')
    // Only the outer ButtonGroup has `data-disabled`, NOT AlertClose
    expect(html.match(/data-disabled\b/g)?.length).toBe(1)
  })

  it('throws [Veylo UI] strict context error when any compound subpart is rendered outside <AlertRoot>', async () => {
    await expect(
      renderToString(
        createSSRApp(
          defineComponent({
            render() {
              return h(AlertTitle, null, {
                default: () => 'Orphan',
              })
            },
          }),
        ),
      ),
    ).rejects.toThrow('[Veylo UI] <AlertTitle> must be used inside <AlertRoot>.')

    await expect(
      renderToString(
        createSSRApp(
          defineComponent({
            render() {
              return h(AlertAction, null, {
                default: () => 'Orphan',
              })
            },
          }),
        ),
      ),
    ).rejects.toThrow('[Veylo UI] <AlertAction> must be used inside <AlertRoot>.')

    await expect(
      renderToString(
        createSSRApp(
          defineComponent({
            render() {
              return h(AlertClose)
            },
          }),
        ),
      ),
    ).rejects.toThrow('[Veylo UI] <AlertClose> must be used inside <AlertRoot>.')
  })

  it('supports polymorphic #render on AlertClose and emits dev warnings on invalid AlertRoot enums', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(AlertRoot, { variant: 'bogus' as any, color: 'info' as any }, {
              default: () => h(AlertClose, null, {
                render: ({ props, state }: { props: Record<string, unknown>, state: { disabled: boolean } }) =>
                  h('a', {
                    ...props,
                    'href': '#dismiss',
                    'data-state-disabled': String(state.disabled),
                  }, 'X'),
              }),
            })
          },
        }),
      ),
    )

    expect(html).toContain('<a ')
    expect(html).toContain('href="#dismiss"')
    expect(html).toContain('data-slot="alert-close"')
    expect(html).toContain('data-state-disabled="false"')
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[Veylo UI][AlertRoot]'))
    warnSpy.mockRestore()
  })
})

describe('alert / AlertRoot live reactive mount', () => {
  it('reactively updates variant/color classes, role, AlertClose dynamic aria-label, and emits @close', async () => {
    const { createApp, root } = createMockHost()
    const color = ref<'accent' | 'danger' | undefined>(undefined)
    const variant = ref<'primary' | 'soft'>('primary')
    const customCloseAria = ref<string | undefined>(undefined)
    const closeCount = ref(0)

    const App = defineComponent({
      setup() {
        return () => h('div', [
          h(Alert, {
            variant: variant.value,
            color: color.value,
            title: 'Status',
            closable: true,
            onClose() {
              closeCount.value += 1
            },
          }),
          h(AlertRoot, { color: 'accent' }, {
            default: () => [
              h(AlertTitle, null, {
                default: () => 'Custom',
              }),
              h(AlertClose, { 'aria-label': customCloseAria.value }),
            ],
          }),
        ])
      },
    })

    createApp(App).mount(root)
    await nextTick()
    await nextTick()

    const container = root.children[0] as MockElement
    const alertEl = container.children[0] as MockElement
    const compoundEl = container.children[1] as MockElement

    expect(alertEl.props.role).toBe('status')
    expect(alertEl.props.class).toBe('alert alert--primary')

    // Locate AlertClose button and trigger click -> emits @close on <Alert>
    const closeBtn = alertEl.children.find(
      (node): node is MockElement => node.nodeType === 1 && node.props['data-slot'] === 'alert-close',
    )
    expect(closeBtn).toBeTruthy()
    expect(closeBtn?.props['aria-label']).toBe('Close')
    ;(closeBtn!.props.onClick as (ev: { defaultPrevented: boolean, preventDefault: () => void }) => void)({
      defaultPrevented: false,
      preventDefault() {},
    })
    expect(closeCount.value).toBe(1)

    // Verify dynamic aria-label fallback -> override -> fallback on AlertClose (without manual closeAttrs)
    const compoundClose = compoundEl.children.find(
      (node): node is MockElement => node.nodeType === 1 && node.props['data-slot'] === 'alert-close',
    )
    expect(compoundClose?.props['aria-label']).toBe('Close')
    customCloseAria.value = 'Dismiss custom alert'
    await nextTick()
    expect(compoundClose?.props['aria-label']).toBe('Dismiss custom alert')
    customCloseAria.value = undefined
    await nextTick()
    expect(compoundClose?.props['aria-label']).toBe('Close')

    // Reactive color & variant update switches class and role live
    variant.value = 'soft'
    color.value = 'danger'
    await nextTick()
    expect(alertEl.props.role).toBe('alert')
    expect(alertEl.props.class).toBe('alert alert--soft alert--danger')
  })
})
