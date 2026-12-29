import type { FunctionalComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { createSSRApp, defineComponent, h, ref, vShow, withDirectives } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Button from '../../button/Button.vue'
import { Polymorphic } from '../polymorphic'

describe('polymorphic', () => {
  it('renders a single-root element on the default fast path and merges host class via Vue array', async () => {
    const app = createSSRApp({
      render: () => h(
        Polymorphic,
        {
          tag: 'button',
          class: 'button button--primary',
          bindings: { class: 'custom-cta', type: 'button' },
          state: { loading: false },
        },
        {
          default: () => h('span', { class: 'button__content' }, 'Save'),
        },
      ),
    })

    const html = await renderToString(app)
    expect(html).toBe('<button class="button button--primary custom-cta" type="button"><span class="button__content">Save</span></button>')
  })

  it('preserves single-root v-show compatibility on Button (no Fragment root)', async () => {
    const app = createSSRApp({
      render: () => withDirectives(
        h(Button, null, {
          default: () => 'Hidden action',
        }),
        [
          [vShow, false],
        ],
      ),
    })

    const html = await renderToString(app)
    expect(html).toMatch(/^<button\b/)
    expect(html).toContain('display:none')
    expect(html).toContain('Hidden action')
  })

  it('delegates to #render and preserves stable `children` FunctionalComponent identity across renders', async () => {
    const seenChildren: FunctionalComponent[] = []
    const loading = ref(false)

    const Host = defineComponent({
      setup() {
        return () => h(
          Button,
          { loading: loading.value },
          {
            default: () => 'Docs',
            render: ({ props, state, children }: {
              props: Record<string, unknown>
              state: { loading: boolean }
              children: FunctionalComponent
            }) => {
              seenChildren.push(children)
              return [
                h('a', {
                  ...props,
                  'href': '/docs',
                  'data-state-loading': String(state.loading),
                }, [
                  h(children),
                ]),
              ]
            },
          },
        )
      },
    })

    const html1 = await renderToString(createSSRApp(Host))
    expect(html1).toContain('<a ')
    expect(html1).toContain('href="/docs"')
    expect(html1).toContain('data-state-loading="false"')
    expect(html1).toContain('Docs')

    loading.value = true
    const html2 = await renderToString(createSSRApp(Host))
    expect(html2).toContain('data-state-loading="true"')
    expect(html2).toContain('data-slot="button-spinner"')
    expect(seenChildren).toHaveLength(2)
    expect(typeof seenChildren[0]).toBe('function')
  })
})
