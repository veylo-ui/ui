import { describe, expect, it, vi } from 'vitest'
import { createRenderer, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Button from '../../button/Button.vue'
import { buttonGroupVariants } from '../button-group.variants'
import ButtonGroup from '../ButtonGroup.vue'

interface MockElement {
  nodeType: 1
  tag: string
  tagName: string
  localName: string
  props: Record<string, unknown>
  children: MockNode[]
  parent: MockElement | null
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
        focus() {},
        blur() {},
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

describe('buttonGroupVariants', () => {
  it('outputs clean BEM classes for orientation, fullWidth, and showSeparator', () => {
    expect(buttonGroupVariants()).toBe('button-group button-group--horizontal')
    expect(buttonGroupVariants({ orientation: 'vertical' })).toBe('button-group button-group--vertical')
    expect(buttonGroupVariants({ fullWidth: true })).toBe('button-group button-group--horizontal button-group--full-width')
    expect(buttonGroupVariants({ showSeparator: false })).toBe('button-group button-group--horizontal button-group--no-separator')
  })
})

describe('buttonGroup.vue (SSR, Context, & Nesting)', () => {
  it('propagates visual props with nearest override and enforces logical OR for disabled', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              ButtonGroup,
              {
                'size': 'sm',
                'variant': 'outline',
                'color': 'accent',
                'disabled': true,
                'fullWidth': true,
                'aria-label': 'Actions',
              },
              {
                default: () => [
                  // Inherits size, variant, color, fullWidth, and disabled
                  h(Button, null, {
                    default: () => 'Inherited',
                  }),
                  // Overrides visual props locally, but CANNOT bypass group `disabled`
                  h(
                    Button,
                    {
                      size: 'lg',
                      variant: 'soft',
                      color: 'danger',
                      fullWidth: false,
                      disabled: false,
                    },
                    {
                      default: () => 'Overridden',
                    },
                  ),
                ],
              },
            )
          },
        }),
      ),
    )

    expect(html).toContain('role="group"')
    expect(html).toContain('data-slot="button-group"')
    expect(html).toContain('data-orientation="horizontal"')
    expect(html).toContain('data-disabled')
    expect(html).toContain('aria-label="Actions"')
    expect(html).toContain('button-group button-group--horizontal button-group--full-width')

    // First button inherits all group visual props + disabled
    expect(html).toContain('button button--sm button--outline button--accent button--full-width')
    // Second button overrides size, variant, color, and fullWidth=false
    expect(html).toContain('button button--lg button--soft button--danger"')
    // Both buttons and the group are disabled (logical OR prevents child `disabled: false` from bypassing)
    expect(html.match(/data-disabled\b/g)?.length).toBe(3)
  })

  it('cascades size/variant/color/disabled across nested ButtonGroups while keeping orientation & fullWidth scoped', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              ButtonGroup,
              {
                size: 'sm',
                variant: 'tertiary',
                orientation: 'vertical',
                fullWidth: true,
              },
              {
                default: () => [
                  h(ButtonGroup, null, {
                    default: () => [
                      h(Button, null, {
                        default: () => 'A',
                      }),
                      h(Button, null, {
                        default: () => 'B',
                      }),
                    ],
                  }),
                  h(ButtonGroup, { variant: 'outline' }, {
                    default: () => [
                      h(Button, null, {
                        default: () => 'C',
                      }),
                    ],
                  }),
                ],
              },
            )
          },
        }),
      ),
    )

    // Outer is vertical + full-width; inner groups default back to horizontal and do NOT inherit fullWidth
    expect(html).toContain('button-group button-group--vertical button-group--full-width')
    expect(html).toContain('button-group button-group--horizontal"')
    // First inner group's buttons inherit outer sm + tertiary (without fullWidth)
    expect(html).toContain('button button--sm button--tertiary"')
    // Second inner group overrides variant to outline while keeping outer sm
    expect(html).toContain('button button--sm button--outline"')
  })

  it('forwards fallthrough attributes cleanly (role override, class merge, style, and scoped default slot state)', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              ButtonGroup,
              {
                'orientation': 'horizontal',
                'role': 'toolbar',
                'aria-label': 'Pagination',
                'class': 'pager',
                'style': { gap: '0px' },
              },
              {
                default: ({ state }: { state: { orientation: string, disabled: boolean } }) => [
                  h(Button, { 'data-parent-orientation': state.orientation }, {
                    default: () => 'Prev',
                  }),
                  h(Button, null, {
                    default: () => 'Next',
                  }),
                ],
              },
            )
          },
        }),
      ),
    )

    expect(html).toContain('role="toolbar"')
    expect(html).toContain('aria-label="Pagination"')
    expect(html).toContain('data-parent-orientation="horizontal"')
    expect(html).toContain('button-group button-group--horizontal pager')
    expect(html).toContain('style="gap:0px;"')
  })

  it('emits dev warning on invalid orientation enum', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(ButtonGroup, { orientation: 'diagonal' as any }, {
              default: () => h(Button, null, {
                default: () => 'One',
              }),
            })
          },
        }),
      ),
    )

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[Veylo UI][ButtonGroup]'))
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('orientation'))
    warnSpy.mockRestore()
  })
})

describe('buttonGroup.vue (live reactive mount)', () => {
  it('reactively updates 0 -> N -> M -> 0 fallthrough attrs and cascades live context changes to descendant Buttons', async () => {
    const { createApp, root } = createMockHost()
    const dynAttrs = ref<Record<string, unknown>>({})
    const groupSize = ref<'sm' | 'md' | 'lg'>('sm')
    const groupVariant = ref<'primary' | 'outline'>('primary')
    const groupDisabled = ref<boolean | undefined>(undefined)

    const App = defineComponent({
      setup() {
        return () =>
          h(
            ButtonGroup,
            {
              size: groupSize.value,
              variant: groupVariant.value,
              disabled: groupDisabled.value,
              ...dynAttrs.value,
            },
            {
              default: () => [
                h(Button, null, {
                  default: () => 'First',
                }),
                h(Button, { color: 'danger' }, {
                  default: () => 'Second',
                }),
              ],
            },
          )
      },
    })

    createApp(App).mount(root)
    await nextTick()
    await nextTick()

    const groupEl = root.children[0] as MockElement
    const buttons = groupEl.children.filter((node): node is MockElement => node.nodeType === 1)
    const firstBtn = buttons[0]!
    const secondBtn = buttons[1]!

    expect(groupEl.props.role).toBe('group')
    expect(groupEl.props['data-slot']).toBe('button-group')
    expect(firstBtn.props.class).toBe('button button--sm button--primary')
    expect(secondBtn.props.class).toBe('button button--sm button--primary button--danger')
    expect(firstBtn.props['data-disabled']).toBeUndefined()

    // 0 -> N dynamic fallthrough attrs (including role override)
    dynAttrs.value = { 'aria-label': 'Editor actions', 'data-testid': 'grp', 'role': 'toolbar' }
    await nextTick()
    expect(groupEl.props['aria-label']).toBe('Editor actions')
    expect(groupEl.props['data-testid']).toBe('grp')
    expect(groupEl.props.role).toBe('toolbar')

    // N -> 0 removal restores default role="group"
    dynAttrs.value = {}
    await nextTick()
    expect(groupEl.props['aria-label']).toBeUndefined()
    expect(groupEl.props['data-testid']).toBeUndefined()
    expect(groupEl.props.role).toBe('group')

    // Reactive context updates propagate live to all child Buttons
    groupSize.value = 'lg'
    groupVariant.value = 'outline'
    groupDisabled.value = true
    await nextTick()
    expect(groupEl.props['data-disabled']).toBe('')
    expect(firstBtn.props.class).toBe('button button--lg button--outline')
    expect(secondBtn.props.class).toBe('button button--lg button--outline button--danger')
    expect(firstBtn.props['data-disabled']).toBe('')
    expect(secondBtn.props['data-disabled']).toBe('')

    // Clearing group disabled re-enables children cleanly
    groupDisabled.value = false
    await nextTick()
    expect(groupEl.props['data-disabled']).toBeUndefined()
    expect(firstBtn.props['data-disabled']).toBeUndefined()
    expect(secondBtn.props['data-disabled']).toBeUndefined()
  })
})
