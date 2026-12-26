import type { InjectionKey, Ref } from 'vue'
import type { Direction } from './types'

/**
 * Sole canonical home for cross-package runtime `Symbol` injection keys.
 * Both `@veylo-ui/vue` and `@veylo-ui/flux` import these keys directly so
 * Vue `provide`/`inject` never splits across duplicate symbol instances.
 */

export interface ConfigContext {
  readonly locale: Readonly<Ref<string>>
  readonly dir: Readonly<Ref<Direction>>
}

export const CONFIG_CONTEXT_KEY: InjectionKey<ConfigContext> = Symbol('@veylo-ui/vue:config')
