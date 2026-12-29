import type { ShallowRef } from 'vue'
import { shallowReadonly, shallowRef } from 'vue'
import { unrefElement } from '../utils/unref-element'

export type ElementRefSetter = (node: unknown) => void

export type UseElementRefReturn<T extends Element = HTMLElement> = readonly [
  Readonly<ShallowRef<T | null>>,
  ElementRefSetter,
]

/**
 * Internal DOM element ref helper for `#render`-capable core composables.
 *
 * Returns a readonly `[el, setEl]` tuple for ergonomic multi-ref destructuring
 * (`const [triggerEl, setTriggerEl] = useElementRef()`).
 * Uses `shallowRef` + `shallowReadonly` (never deep `readonly`, which would wrap
 * native DOM nodes in a Proxy) and unwraps component instances (including Fragment roots)
 * via `unrefElement`.
 *
 * @internal
 */
export function useElementRef<T extends Element = HTMLElement>(): UseElementRefReturn<T> {
  const el = shallowRef<T | null>(null)

  const setEl: ElementRefSetter = (node) => {
    el.value = unrefElement<T>(node)
  }

  return [
    shallowReadonly(el),
    setEl,
  ] as const
}
