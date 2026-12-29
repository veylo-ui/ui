import type { ComputedRef } from 'vue'
import type { Source } from '../types'
import { computed, toValue } from 'vue'

export type VariantMapper = (
  props?: any,
) => string | Record<string, (slotProps?: { class?: string }) => string>

export type VariantMapperInput<V extends VariantMapper> = NonNullable<Parameters<V>[0]>

type NormalizedSlotKeys<T> = 'root' | Exclude<keyof T, 'base'>

export type VariantSlotClasses<V extends VariantMapper>
  = ReturnType<V> extends string
    ? { readonly root: string }
    : { readonly [K in NormalizedSlotKeys<ReturnType<V>>]: string }

/**
 * Internal pure Level-1 style variant composable (component-architecture.md §6.4).
 *
 * Intentionally kept internal (NOT re-exported from `@veylo-ui/vue/composables`).
 * Unifies `tailwind-variants/lite`'s `base` convention to Veylo UI's canonical `root` key:
 * - Single-slot recipes (`string`) normalize to `{ root }`.
 * - Multi-slot recipes normalize `base` -> `root` (or keep explicit `root` and drop empty `base`),
 *   keeping `classes.value.root`, `bindings.root`, `data-slot="root"`, and `slotClasses.root` 100% aligned.
 *
 * @internal
 */
export function useVariants<V extends VariantMapper>(
  variants: V,
  props?: Source<VariantMapperInput<V>>,
): ComputedRef<VariantSlotClasses<V>> {
  return computed(() => {
    const resolved = variants(toValue(props))

    if (typeof resolved === 'string')
      return { root: resolved } as VariantSlotClasses<V>

    const result: Record<string, string> = {}
    const hasExplicitRoot = 'root' in resolved

    for (const [slotName, slotFn] of Object.entries(resolved)) {
      if (slotName === 'base') {
        if (!hasExplicitRoot)
          result.root = slotFn()
        continue
      }

      result[slotName] = slotFn()
    }

    return result as VariantSlotClasses<V>
  })
}
