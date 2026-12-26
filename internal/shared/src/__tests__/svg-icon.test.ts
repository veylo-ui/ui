import { describe, expect, it } from 'vitest'
import { compileSvgToVueFunctional } from '../svg-icon'

describe('svgIcon', () => {
  it('compiles raw SVG into a stateless Vue 3 functional component with module-level static caching', () => {
    const svg = [
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">',
      '  <circle cx="12" cy="12" r="9" opacity="0.25" />',
      '  <path d="M21 12a9 9 0 0 0-9-9" />',
      '</svg>',
    ].join('\n')

    const code = compileSvgToVueFunctional(svg, '/icons/svg/spinner.svg')

    expect(code).toContain('import { mergeProps as _mergeIconProps } from "vue"')
    expect(code).toContain('_ctx.attrs')
    expect(code).toContain('_cache[0]')
    expect(code).toContain('const _iconCache = []')
    expect(code).toContain('const SpinnerIcon = (props, ctx) => {')
    expect(code).toContain('return render({ attrs }, _iconCache)')
    expect(code).toContain('SpinnerIcon.displayName = "SpinnerIcon"')
    expect(code).toContain('export default SpinnerIcon')
  })

  it('derives PascalCase displayName with Icon suffix from kebab-case filenames', () => {
    const code = compileSvgToVueFunctional('<svg viewBox="0 0 16 16"><path d="M0 0" /></svg>', '/icons/chevron-down.svg')
    expect(code).toContain('ChevronDownIcon.displayName = "ChevronDownIcon"')
  })

  it('throws a clear error when input lacks an <svg> root element', () => {
    expect(() => compileSvgToVueFunctional('<div>not svg</div>', '/icons/bad.svg')).toThrow(
      'Invalid SVG file',
    )
  })
})
