import type { Primitive, PropsOf, SlotName } from '@ui-sdk/core'
import type { PrimitiveHandle } from '@ui-sdk/vue/primitive'
import type { ComponentPublicInstance, ComputedRef } from 'vue'
import { computed } from 'vue'
import { mergeSpaceDelimited, SPACE_DELIMITED_ARIA_KEYS } from '../utils/compose-props'

/**
 * Callback ref accepted by `@ui-sdk/vue`'s internal WeakMap-cached `bothRefs`.
 * Strictly typed as a function (not a Vue `Ref` object) because `bothRefs` invokes `ref(el)` directly.
 */
export type SlotRefCallback = (
  el: Element | ComponentPublicInstance | null,
) => void

export interface UseSlotOptions<
  P extends Primitive,
  S extends SlotName<P>,
> {
  /** Optional consumer attrs forwarded into `@ui-sdk` `handle.slot` (`takeOwnId`, `yieldToAuthor`, user-first listeners). */
  attrs?: Record<string, unknown>
  /** Optional slot-specific props forwarded as the 2nd argument to `handle.slot`. */
  slotProps?: PropsOf<P, S>
  /**
   * Optional internal callback ref (e.g. `setEl` from `useElementRef`).
   * Handed directly to `@ui-sdk` `handle.slot` so its built-in WeakMap `bothRefs`
   * merges it stably with the primitive's `partRef`.
   */
  ref?: SlotRefCallback
  /**
   * Post-slot attribute extension (aligned with `@ui-sdk/vue` `usePart`'s `extend`).
   * Runs AFTER `handle.slot` so component-level state attrs (`data-loading`, `aria-busy`, etc.)
   * are never overwritten by `@ui-sdk` defaults, while space-delimited ARIA attributes
   * (`aria-describedby`, `aria-controls`, etc.) are deduplicated and joined rather than clobbered.
   */
  extend?: Record<string, unknown>
}

/**
 * Internal bridge between Veylo headless composables and `@ui-sdk/vue`'s `handle.slot`.
 *
 * Uses the same single-getter signature as `usePrimitive(primitive, () => ...)` and
 * `useVariants(variants, () => ...)` so callers never nest multiple per-field getters.
 *
 * Guarantees:
 * 1. Vue 3.5 `useAttrs()` 0-key → N-key reactivity (explicit property read before `for..in` copy).
 * 2. Zero custom `mergeRefs` (delegates internal callback ref merging to `@ui-sdk`'s WeakMap `bothRefs`).
 * 3. Exact post-slot `extend` ordering matching `@ui-sdk/vue` `usePart`.
 * 4. Three-way deduplicated joining of space-delimited ARIA attributes (`rawAttrs` + `@ui-sdk` + `extend`)
 *    without violating `@ui-sdk`'s `yieldToAuthor` on `aria-labelledby`.
 *
 * @internal
 */
export function useSlot<P extends Primitive, S extends SlotName<P>>(
  handle: PrimitiveHandle<P>,
  slot: S,
  options?: () => UseSlotOptions<P, S>,
): ComputedRef<Record<string, unknown>> {
  return computed(() => {
    const resolved = options?.()
    const rawAttrs = resolved?.attrs
    const refCallback = resolved?.ref
    const extra = resolved?.extend

    // 1. Copy attrs without `{ ...proxy }` spread; touch `.class` so empty Vue 3.5 `useAttrs()` proxies still track.
    let user: Record<string, unknown> | undefined
    if (rawAttrs || refCallback) {
      user = {}
      if (rawAttrs) {
        void rawAttrs.class
        for (const key in rawAttrs)
          user[key] = rawAttrs[key]
      }
      // Vue strips component `ref` via `isReservedProp`; hand internal callback ref to `@ui-sdk`'s `bothRefs`.
      if (refCallback)
        user.ref = refCallback
    }

    // 2. Delegate core merging to `@ui-sdk` (`takeOwnId`, `yieldToAuthor`, class/style, user-first listeners, `bothRefs`).
    const result = handle.slot(slot, resolved?.slotProps, user)

    // 3. Boundary 1: join space-delimited ARIA attributes present on both `rawAttrs` and `@ui-sdk` output.
    if (rawAttrs) {
      for (const key of SPACE_DELIMITED_ARIA_KEYS) {
        const userVal = rawAttrs[key]
        const slotVal = result[key]
        if (typeof userVal === 'string' && typeof slotVal === 'string' && userVal !== slotVal)
          result[key] = mergeSpaceDelimited([userVal, slotVal])
      }
    }

    // 4. Boundary 2: apply post-slot `extend` (joining space-delimited ARIA attributes instead of clobbering).
    if (extra) {
      for (const key in extra) {
        const value = extra[key]
        if (value === undefined)
          continue
        if (
          SPACE_DELIMITED_ARIA_KEYS.has(key)
          && typeof value === 'string'
          && typeof result[key] === 'string'
          && result[key] !== value
        ) {
          result[key] = mergeSpaceDelimited([result[key] as string, value])
        }
        else {
          result[key] = value
        }
      }
    }

    return result
  })
}
