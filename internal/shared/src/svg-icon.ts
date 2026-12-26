import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { compile } from '@vue/compiler-dom'

const SVG_OPEN_TAG_RE = /<svg\b([^>]*)>/i
const XML_PROLOG_RE = /^\s*<\?xml[\s\S]*?\?>\s*/i

function toIconDisplayName(filePath: string): string {
  const stem = basename(filePath, '.svg')
  const pascal = stem
    .split(/[^a-z0-9]+/i)
    .filter(Boolean)
    .map(part => part[0]!.toUpperCase() + part.slice(1))
    .join('')

  return pascal.endsWith('Icon')
    ? pascal
    : `${pascal}Icon`
}

/**
 * Compiles raw `.svg` markup into a stateless Vue 3 FunctionalComponent module
 * with Vue 3.5 module-level Static Hoisting (`_iconCache` + `hoistStatic: true`)
 * and automatic `props` + `attrs` merging onto the root `<svg>` element
 * (preserving `class`, `style`, `aria-*`, and `data-icon-*`).
 */
export function compileSvgToVueFunctional(rawSvg: string, filePath: string): string {
  const cleaned = rawSvg.replace(XML_PROLOG_RE, '').trim()
  if (!SVG_OPEN_TAG_RE.test(cleaned))
    throw new Error(`[svg-icon] Invalid SVG file (missing <svg> root): ${filePath}`)

  const patched = cleaned.replace(SVG_OPEN_TAG_RE, '<svg$1 v-bind="attrs">')
  const { code } = compile(patched, {
    mode: 'module',
    hoistStatic: true,
    filename: filePath,
  })

  const componentName = toIconDisplayName(filePath)
  const internalCode = code.replace('export function render(', 'function render(')

  return [
    'import { mergeProps as _mergeIconProps } from "vue"',
    internalCode,
    'const _iconCache = []',
    `const ${componentName} = (props, ctx) => {`,
    '  const attrs = ctx?.attrs && ctx.attrs !== props ? _mergeIconProps(props, ctx.attrs) : (props ?? {})',
    '  return render({ attrs }, _iconCache)',
    '}',
    `${componentName}.displayName = ${JSON.stringify(componentName)}`,
    `export default ${componentName}`,
  ].join('\n')
}

export interface SvgIconPlugin {
  name: string
  enforce: 'pre'
  load: (id: string) => Promise<{ code: string, map: null } | null>
}

/**
 * Shared Rolldown (`tsdown`) & Vite (`vitest`) plugin that compiles `.svg` files
 * into zero-instance Vue 3 functional components with static node hoisting.
 */
export function svgIcon(): SvgIconPlugin {
  return {
    name: 'veylo:svg-icon',
    enforce: 'pre',
    async load(id: string) {
      const cleanId = id.split('?')[0]
      if (!cleanId || !cleanId.endsWith('.svg'))
        return null

      const raw = await readFile(cleanId, 'utf8')
      const code = compileSvgToVueFunctional(raw, cleanId)
      return { code, map: null }
    },
  }
}
