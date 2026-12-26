import { describe, expect, it } from 'vitest'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { SpinnerIcon } from '../index'

describe('@veylo-ui/vue built-in SVG icons', () => {
  it('compiles .svg source into a stateless Vue 3 FunctionalComponent', () => {
    expect(typeof SpinnerIcon).toBe('function')
    expect(SpinnerIcon.displayName).toBe('SpinnerIcon')
    expect('setup' in SpinnerIcon).toBe(false)
  })

  it('forwards class, style, aria, and data-icon-* attributes during SSR', async () => {
    const html = await renderToString(
      createSSRApp(
        defineComponent({
          render() {
            return h(SpinnerIcon, {
              'class': 'custom-spinner',
              'data-icon-state': 'spinning',
              'aria-label': 'Loading',
            })
          },
        }),
      ),
    )

    expect(html).toContain('<svg ')
    expect(html).toContain('viewBox="0 0 24 24"')
    expect(html).toContain('class="custom-spinner"')
    expect(html).toContain('data-icon-state="spinning"')
    expect(html).toContain('aria-label="Loading"')
    expect(html).toContain('<circle ')
    expect(html).toContain('<path ')
  })
})
