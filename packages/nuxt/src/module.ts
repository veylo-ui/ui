import type { NuxtModule } from '@nuxt/schema'
import { addComponent, defineNuxtModule } from '@nuxt/kit'

export interface ModuleOptions {
  /**
   * Optional component name prefix to prevent collisions in multi-UI-library apps.
   * Defaults to empty string (prefix-free PascalCase).
   */
  prefix?: string

  /**
   * Automatically inject `@veylo-ui/styles` into `nuxt.options.css`.
   * Set to `false` if importing `@veylo-ui/styles` directly inside your Tailwind v4 CSS entry.
   * @default true
   */
  css?: boolean

  /**
   * Auto-register `@veylo-ui/flux` components when installed.
   * @default true
   */
  flux?: boolean
}

const VUE_COMPONENTS: readonly string[] = [
  'Alert',
  'AlertRoot',
  'AlertIndicator',
  'AlertTitle',
  'AlertDescription',
  'AlertAction',
  'AlertClose',
  'Button',
  'ButtonGroup',
  'Switch',
]

const FLUX_COMPONENTS: readonly string[] = [
  // v1.0 MVP AI streaming components will be registered here in Phase 2.
]

const module: NuxtModule<ModuleOptions> = defineNuxtModule<ModuleOptions>({
  meta: {
    name: '@veylo-ui/nuxt',
    configKey: 'veylo',
    compatibility: {
      nuxt: '>=4.0.0',
    },
  },
  defaults: {
    prefix: '',
    css: true,
    flux: true,
  },
  setup(options, nuxt) {
    const prefix = options.prefix ?? ''

    if (options.css) {
      if (!nuxt.options.css.includes('@veylo-ui/styles/layer.css'))
        nuxt.options.css.unshift('@veylo-ui/styles/layer.css')

      if (!nuxt.options.css.includes('@veylo-ui/styles'))
        nuxt.options.css.push('@veylo-ui/styles')
    }

    for (const name of VUE_COMPONENTS) {
      addComponent({
        name: `${prefix}${name}`,
        export: name,
        filePath: '@veylo-ui/vue',
      })
    }

    if (options.flux) {
      for (const name of FLUX_COMPONENTS) {
        addComponent({
          name: `${prefix}${name}`,
          export: name,
          filePath: '@veylo-ui/flux',
        })
      }
    }
  },
})

export default module
