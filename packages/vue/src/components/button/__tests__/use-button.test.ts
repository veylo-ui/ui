import type { ButtonExpose } from '../button.types'
import { describe, expect, it, vi } from 'vitest'
import { createRenderer, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { buttonVariants } from '../button.variants'
import Button from '../Button.vue'
import { useButton } from '../use-button'

function createDeferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function createClickEvent() {
  const event = {
    defaultPrevented: false,
    preventDefault() {
      event.defaultPrevented = true
    },
  }
  return event as unknown as MouseEvent
}

async function runInSetup<T>(factory: () => T): Promise<T> {
  let result!: T
  const app = createSSRApp(
    defineComponent({
      setup() {
        result = factory()
        return () => h('div')
      },
    }),
  )
  await renderToString(app)
  return result
}

describe('buttonVariants', () => {
  it('outputs self-contained variant classes with NO default color class when color is omitted', () => {
    expect(buttonVariants()).toBe('button button--md button--primary')
    expect(buttonVariants({ variant: 'secondary' })).toBe('button button--md button--secondary')
    expect(buttonVariants({ variant: 'tertiary' })).toBe('button button--md button--tertiary')
    expect(buttonVariants({ variant: 'outline' })).toBe('button button--md button--outline')
    expect(
      buttonVariants({
        size: 'sm',
        variant: 'soft',
        color: 'danger',
        fullWidth: true,
        iconOnly: true,
      }),
    ).toBe('button button--sm button--soft button--danger button--full-width button--icon-only')
  })
})

describe('useButton (pure headless behavior)', () => {
  it('exposes style-agnostic behavioral root bindings reusable by host micro-controls', async () => {
    const result = await runInSetup(() => useButton())

    const root = result.rootBindings.value
    expect(root.class).toBeUndefined()
    expect(root['data-slot']).toBe('button')
    expect(root['data-loading']).toBeUndefined()
    expect(root['data-disabled']).toBeUndefined()
  })

  it('tracks opt-in wait(promise) loading state synchronously and clears on settle', async () => {
    const deferred = createDeferred()
    const result = await runInSetup(() =>
      useButton({
        onClick: (_e, { wait }) => {
          void wait(deferred.promise)
        },
      }),
    )

    const onClick = result.rootBindings.value.onClick as (e: MouseEvent) => void
    onClick(createClickEvent())

    expect(result.isLoading.value).toBe(true)
    expect(result.isPending.value).toBe(true)
    expect(result.rootBindings.value['data-loading']).toBe('')
    expect(result.rootBindings.value['aria-busy']).toBe('true')
    expect(result.rootBindings.value['aria-disabled']).toBe('true')

    deferred.resolve()
    await deferred.promise
    await nextTick()
    await Promise.resolve()

    expect(result.isLoading.value).toBe(false)
    expect(result.isPending.value).toBe(false)
  })

  it('tracks wait() even when invoked asynchronously after an await and survives rejection safely', async () => {
    const deferred = createDeferred()
    const caught = vi.fn()
    const result = await runInSetup(() =>
      useButton({
        onClick: async (_e, { wait }) => {
          await Promise.resolve()
          try {
            await wait(deferred.promise)
          }
          catch (err) {
            caught(err)
          }
        },
      }),
    )

    const onClick = result.rootBindings.value.onClick as (e: MouseEvent) => void
    onClick(createClickEvent())
    await Promise.resolve()

    expect(result.isLoading.value).toBe(true)

    deferred.reject(new Error('network failed'))
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(caught).toHaveBeenCalledTimes(1)
    expect(result.isLoading.value).toBe(false)
  })

  it('does NOT enter loading state for fire-and-forget async click handlers without wait()', async () => {
    const deferred = createDeferred()
    const result = await runInSetup(() =>
      useButton({
        onClick: async () => {
          await deferred.promise
        },
      }),
    )

    const onClick = result.rootBindings.value.onClick as (e: MouseEvent) => void
    onClick(createClickEvent())

    expect(result.isLoading.value).toBe(false)
    deferred.resolve()
  })

  it('blocks click events when controlled loading prop is true', async () => {
    const loading = ref(true)
    const onClickSpy = vi.fn()
    const result = await runInSetup(() =>
      useButton({
        loading: () => loading.value,
        onClick: onClickSpy,
      }),
    )

    const event = createClickEvent()
    ;(result.rootBindings.value.onClick as (e: MouseEvent) => void)(event)

    expect(onClickSpy).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(true)
  })
})

describe('button.vue (SFC composition & SSR)', () => {
  it('merges consumer attrs, self-contained variant classes, and logical slots under SSR', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              Button,
              {
                'class': 'custom-cta',
                'aria-describedby': 'hint-1',
                'variant': 'soft',
                'color': 'success',
              },
              {
                start: () => h('span', '+'),
                default: () => 'Create',
                end: () => h('span', '->'),
              },
            )
          },
        }),
      ),
    )

    expect(html).toContain('data-slot="button"')
    expect(html).toContain('button button--md button--soft button--success custom-cta')
    expect(html).toContain('aria-describedby="hint-1"')
    expect(html).toContain('data-slot="button-start"')
    expect(html).toContain('data-slot="button-content"')
    expect(html).toContain('data-slot="button-end"')
  })

  it('forwards consumer id and protects primitive data-slot via @ui-sdk handle.slot', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              Button,
              {
                'id': 'submit-cta',
                'data-slot': 'ignored-override',
                'aria-label': 'Submit form',
              },
              {
                default: () => 'Submit',
              },
            )
          },
        }),
      ),
    )

    expect(html).toContain('id="submit-cta"')
    expect(html).toContain('data-slot="button"')
    expect(html).not.toContain('data-slot="ignored-override"')
    expect(html).toContain('aria-label="Submit form"')
  })

  it('omits color modifier class when color prop is not passed and supports polymorphic #render', async () => {
    const linkHtml = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(
              Button,
              { variant: 'outline', class: 'nav-cta' },
              {
                render: ({ props, children }: { props: Record<string, unknown>, children: unknown }) =>
                  h(
                    'a',
                    { ...props, href: '/docs' },
                    [
                      h(children as any),
                    ],
                  ),
                default: () => 'Docs',
              },
            )
          },
        }),
      ),
    )

    expect(linkHtml).toContain('<a ')
    expect(linkHtml).toContain('href="/docs"')
    expect(linkHtml).toContain('button button--md button--outline nav-cta')
    expect(linkHtml).not.toContain('button--default')
    expect(linkHtml).toContain('Docs')
  })

  it('emits dev warning when iconOnly lacks an accessible label', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(Button, { iconOnly: true }, {
              default: () => '★',
            })
          },
        }),
      ),
    )

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[Veylo UI][Button]'))
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('iconOnly'))

    warnSpy.mockRestore()
  })
})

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

describe('button.vue (live reactive mount)', () => {
  it('reactively updates fallthrough attrs across 0 -> N -> M -> 0 and preserves ButtonExpose ref', async () => {
    const { createApp, root } = createMockHost()
    const dynAttrs = ref<Record<string, unknown>>({})
    const loading = ref(false)
    const btnRef = ref<(ButtonExpose & { $el?: MockElement }) | null>(null)

    const App = defineComponent({
      setup() {
        return () =>
          h(
            Button,
            {
              ref: btnRef,
              loading: loading.value,
              ...dynAttrs.value,
            },
            {
              default: () => 'Submit',
            },
          )
      },
    })

    createApp(App).mount(root)
    await nextTick()
    await nextTick()

    const el = root.children[0] as MockElement
    expect(el.tag).toBe('button')
    expect(el.props.class).toBe('button button--md button--primary')

    // `<Button ref="btnRef" />` receives ButtonExpose (`focus`/`blur`) plus Vue's native `$el` (no custom `el`)
    expect(typeof btnRef.value?.focus).toBe('function')
    expect(typeof btnRef.value?.blur).toBe('function')
    expect('el' in (btnRef.value ?? {})).toBe(false)
    expect(Object.is(btnRef.value?.$el, el)).toBe(true)
    btnRef.value?.focus()
    expect(el.focused).toBe(true)
    btnRef.value?.blur()
    expect(el.focused).toBe(false)

    // 0 -> N dynamic attrs + listener
    const hoverSpy = vi.fn()
    dynAttrs.value = {
      'id': 'cta-1',
      'data-testid': 'submit-btn',
      'aria-label': 'Submit form',
      'class': 'extra-cta',
      'onMouseenter': hoverSpy,
    }
    await nextTick()

    expect(el.props.id).toBe('cta-1')
    expect(el.props['data-testid']).toBe('submit-btn')
    expect(el.props['aria-label']).toBe('Submit form')
    expect(el.props.class).toBe('button button--md button--primary extra-cta')
    ;(el.props.onMouseenter as () => void)()
    expect(hoverSpy).toHaveBeenCalledTimes(1)

    // N -> M update
    dynAttrs.value = {
      'id': 'cta-2',
      'data-testid': 'submit-btn-2',
      'aria-label': 'Confirm submit',
      'class': 'updated-cta',
    }
    await nextTick()
    expect(el.props.id).toBe('cta-2')
    expect(el.props['data-testid']).toBe('submit-btn-2')
    expect(el.props['aria-label']).toBe('Confirm submit')
    expect(el.props.class).toBe('button button--md button--primary updated-cta')

    // N -> 0 removal
    dynAttrs.value = {}
    await nextTick()
    expect(el.props['data-testid']).toBeUndefined()
    expect(el.props['aria-label']).toBeUndefined()
    expect(el.props.class).toBe('button button--md button--primary')

    // Controlled loading toggles cleanly without polluting attrs
    loading.value = true
    await nextTick()
    expect(el.props['data-loading']).toBe('')
    expect(el.props['aria-busy']).toBe('true')
    expect(el.props['aria-disabled']).toBe('true')

    loading.value = false
    await nextTick()
    expect(el.props['data-loading']).toBeUndefined()
    expect(el.props['aria-busy']).toBeUndefined()
    expect(el.props['aria-disabled']).toBeUndefined()
  })

  it('merges host-level useButton({ extend }) safely without clobbering internal setEl or consumer listeners', async () => {
    const { createApp, root } = createMockHost()
    const { useButton } = await import('../use-button')
    const hostRef = vi.fn()
    const userKeydown = vi.fn()
    const hostKeydown = vi.fn()
    const customAria = ref<string | undefined>(undefined)
    let exposedFocus: (() => void) | undefined

    const HostMicroControl = defineComponent({
      inheritAttrs: false,
      setup(_props, { attrs }) {
        const { rootBindings, focus } = useButton({
          type: () => 'button',
          attrs: () => attrs,
          extend: () => ({
            'ref': hostRef,
            'data-slot': 'host-close',
            'aria-label': attrs['aria-label'] || attrs['aria-labelledby']
              ? undefined
              : 'Close',
            'aria-describedby': 'host-hint',
            'onKeydown': hostKeydown,
          }),
        })
        exposedFocus = focus
        return () => h('button', rootBindings.value, '×')
      },
    })

    createApp(defineComponent({
      render: () => h(HostMicroControl, {
        'aria-label': customAria.value,
        'aria-describedby': 'user-hint',
        'onKeydown': userKeydown,
      }),
    })).mount(root)
    await nextTick()
    await nextTick()

    const el = root.children[0] as MockElement
    expect(el.props['data-slot']).toBe('host-close')
    expect(el.props['aria-label']).toBe('Close')
    expect(el.props['aria-describedby']).toBe('user-hint host-hint')

    // Internal setEl and hostRef both received the mounted element
    expect(hostRef).toHaveBeenCalled()
    exposedFocus?.()
    expect(el.focused).toBe(true)

    // Both consumer and host listeners execute in order alongside @ui-sdk's keydown wrapper
    const mockKeyEvent = {
      key: 'Escape',
      defaultPrevented: false,
      preventDefault() {},
    }
    const kd = el.props.onKeydown as Array<(ev: typeof mockKeyEvent) => void> | ((ev: typeof mockKeyEvent) => void)
    if (Array.isArray(kd)) {
      for (const fn of kd)
        fn(mockKeyEvent)
    }
    else {
      kd(mockKeyEvent)
    }
    expect(userKeydown).toHaveBeenCalledTimes(1)
    expect(hostKeydown).toHaveBeenCalledTimes(1)

    // Reactive consumer aria-label overrides fallback cleanly and reverts when cleared
    customAria.value = 'Dismiss banner'
    await nextTick()
    expect(el.props['aria-label']).toBe('Dismiss banner')

    customAria.value = undefined
    await nextTick()
    expect(el.props['aria-label']).toBe('Close')
  })
})
