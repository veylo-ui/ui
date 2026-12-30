import { describe, expect, it } from 'vitest'
import { computed, createSSRApp, defineComponent, h, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createContext } from '../create-context'

describe('createContext', () => {
  it('provides and strictly injects an immutable readonly-Ref context via tuple API', async () => {
    const [provideDemo, useDemo, DEMO_KEY] = createContext<{ readonly label: Readonly<{ value: string }> }>('DemoRoot')
    let injected: string | undefined

    const Child = defineComponent({
      name: 'DemoPart',
      setup() {
        const { label } = useDemo()
        injected = label.value
        return () => h('span', label.value)
      },
    })

    const Root = defineComponent({
      name: 'DemoRoot',
      setup() {
        const label = ref('hello')
        provideDemo({
          label: computed(() => label.value),
        })
        return () => h(Child)
      },
    })

    const html = await renderToString(createSSRApp(Root))
    expect(typeof DEMO_KEY).toBe('symbol')
    expect(injected).toBe('hello')
    expect(html).toContain('hello')
  })

  it('auto-detects caller component name and throws in strict mode outside its provider', async () => {
    const [, useDialog] = createContext<{ readonly id: string }>('DialogRoot')
    let caught: unknown

    const DialogContent = defineComponent({
      name: 'DialogContent',
      setup() {
        try {
          useDialog()
        }
        catch (err) {
          caught = err
        }
        return () => h('div')
      },
    })

    await renderToString(createSSRApp(DialogContent))
    expect(caught).toBeInstanceOf(Error)
    expect((caught as Error).message).toBe('[Veylo UI] <DialogContent> must be used inside <DialogRoot>.')
  })

  it('supports explicit fallback override even on strict contexts (dual-mode consumers)', async () => {
    const [, useToolbar] = createContext<{ readonly orientation: string }>('Toolbar')
    let received: unknown = 'unset'

    const StandaloneToggle = defineComponent({
      name: 'Toggle',
      setup() {
        received = useToolbar(null)
        return () => h('div')
      },
    })

    await renderToString(createSSRApp(StandaloneToggle))
    expect(received).toBeNull()
  })

  it('returns undefined safely when strict is false', async () => {
    const [, useOptionalGroup] = createContext<{ readonly id: string }>('ButtonGroup', false)
    let received: unknown = 'unset'

    const Standalone = defineComponent({
      name: 'Button',
      setup() {
        received = useOptionalGroup()
        return () => h('div')
      },
    })

    await renderToString(createSSRApp(Standalone))
    expect(received).toBeUndefined()
  })
})
