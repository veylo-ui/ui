import type { Primitive, PropsOf, SlotName } from '@ui-sdk/core'
import type { PrimitiveHandle } from '@ui-sdk/vue/primitive'
import type { ComponentPublicInstance, ComputedRef } from 'vue'
import { computed } from 'vue'
import { mergeSpaceDelimited, SPACE_DELIMITED_ARIA_KEYS } from '../utils/compose-props'

/** Matches Vue event prop keys (`onClick`, `onUpdate:modelValue`, `on:custom`), excluding attrs like `once`. */
const ON_RE = /^on[^a-z]/

type EventHandler = (...args: unknown[]) => unknown

/**
 * Callback ref accepted by `useSlot` (Vue `Ref` objects are rejected at compile time).
 */
export type SlotRefCallback = (
  el: Element | ComponentPublicInstance | null,
) => void

/**
 * Attribute extension map accepted by `useSlot`.
 */
export type SlotExtendAttrs = Record<string, unknown> & {
  ref?: SlotRefCallback
}

export interface UseSlotOptions<
  P extends Primitive,
  S extends SlotName<P>,
> {
  /** Consumer attrs forwarded into `handle.slot`. */
  attrs?: Record<string, unknown>
  /** Slot-specific props forwarded as the 2nd argument to `handle.slot`. */
  slotProps?: PropsOf<P, S>
  /**
   * Slot-level attribute extensions.
   * Undefined values are skipped.
   * Scalar attributes preserve falsy values.
   * Refs, classes, styles, and listeners follow their own merge rules.
   */
  extend?: SlotExtendAttrs
}

interface PreparedSlotAttrs {
  user: Record<string, unknown> | undefined
  post: Record<string, unknown> | undefined
}

function collectHandlers(value: unknown, out: EventHandler[]): void {
  if (typeof value === 'function') {
    if (!out.includes(value as EventHandler))
      out.push(value as EventHandler)
  }
  else if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++)
      collectHandlers(value[i], out)
  }
}

/**
 * Merges `attrs.on*` (first) and `extend.on*` (second) when an extension provides an event listener:
 * flattens nested arrays, deduplicates by function identity in first-seen order, returns a bare
 * function for a single callback and a flat array for multiple callbacks.
 * Only invoked when `extend` contains the event key; single-side `attrs` events pass through as-is.
 */
function mergeEventListeners(existing: unknown, incoming: unknown): unknown {
  if (incoming == null)
    return existing

  if ((existing == null || existing === incoming) && typeof incoming === 'function')
    return incoming

  const handlers: EventHandler[] = []
  collectHandlers(existing, handlers)
  collectHandlers(incoming, handlers)

  return handlers.length > 1
    ? handlers
    : handlers[0]
}

/**
 * Copies non-`undefined` consumer `attrs` and classifies each enumerable `extend` key once:
 * - Pre-slot (`ref`, `class`, `style`, `on*`): staged into `user` before calling the SDK.
 *   `extend.ref` currently takes precedence over any manual `attrs.ref` (standard Vue `useAttrs()` strips `ref`).
 * - Post-slot (all other keys): staged into `post` so raw `extend` is never read a second time.
 */
function prepareSlotAttrs(
  rawAttrs: Record<string, unknown> | undefined,
  extra: SlotExtendAttrs | undefined,
): PreparedSlotAttrs {
  let user: Record<string, unknown> | undefined
  let post: Record<string, unknown> | undefined
  const ensureUser = () => (user ??= {})

  if (rawAttrs) {
    // Vue 3.5 `useAttrs()` proxy tracks on `get` rather than `ownKeys`; touching `.class` keeps empty -> non-empty updates reactive.
    void rawAttrs.class
    for (const key in rawAttrs) {
      const value = rawAttrs[key]
      if (value !== undefined)
        ensureUser()[key] = value
    }
  }

  if (extra) {
    for (const key in extra) {
      const value = extra[key]
      if (value === undefined)
        continue

      if (key === 'ref') {
        if (typeof value === 'function')
          ensureUser().ref = value
      }
      else if (key === 'class' || key === 'style') {
        if (value) {
          const target = ensureUser()
          const existing = target[key]
          target[key] = existing
            ? [existing, value]
            : value
        }
      }
      else if (ON_RE.test(key)) {
        const target = ensureUser()
        const merged = mergeEventListeners(target[key], value)
        if (merged !== undefined)
          target[key] = merged
      }
      else {
        ;(post ??= {})[key] = value
      }
    }
  }

  return { user, post }
}

/**
 * Reconciles space-delimited ARIA attributes between consumer `attrs` and SDK output (consumer first).
 * Keys intentionally omitted by the SDK are left untouched.
 */
function reconcileAria(
  result: Record<string, unknown>,
  rawAttrs: Record<string, unknown>,
): void {
  for (const key of SPACE_DELIMITED_ARIA_KEYS) {
    const userVal = rawAttrs[key]
    const slotVal = result[key]
    if (typeof userVal === 'string' && typeof slotVal === 'string' && userVal !== slotVal) {
      const merged = mergeSpaceDelimited([userVal, slotVal])
      if (merged)
        result[key] = merged
    }
  }
}

/**
 * Applies staged post-slot extensions on top of SDK output:
 * string values for space-delimited ARIA keys append deduplicated tokens; all other values override directly.
 */
function applySlotExtensions(
  result: Record<string, unknown>,
  post: Record<string, unknown>,
): void {
  for (const key in post) {
    const value = post[key]
    if (SPACE_DELIMITED_ARIA_KEYS.has(key) && typeof value === 'string') {
      const existing = result[key]
      const merged = typeof existing === 'string'
        ? mergeSpaceDelimited([existing, value])
        : mergeSpaceDelimited([value])
      if (merged)
        result[key] = merged
    }
    else {
      result[key] = value
    }
  }
}

/**
 * `@ui-sdk` slot bridge composable (`@internal`).
 *
 * Ordering per computation:
 * 1. Copy consumer `attrs` and stage pre-slot (`ref`/`class`/`style`/`on*`) vs post-slot `extend` keys.
 * 2. Call `handle.slot(slot, slotProps, user)` once.
 * 3. Reconcile space-delimited ARIA between `attrs` and SDK output, then apply post-slot extensions.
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
    const { user, post } = prepareSlotAttrs(rawAttrs, resolved?.extend)

    const result = handle.slot(slot, resolved?.slotProps, user)

    if (rawAttrs)
      reconcileAria(result, rawAttrs)

    if (post)
      applySlotExtensions(result, post)

    return result
  })
}
