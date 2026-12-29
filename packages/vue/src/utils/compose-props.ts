import type { ComponentPublicInstance, Ref, VNodeRef } from 'vue'
import { isRef, mergeProps } from 'vue'

/** @internal */
export const SPACE_DELIMITED_ARIA_KEYS = new Set([
  'aria-describedby',
  'aria-labelledby',
  'aria-controls',
  'aria-owns',
  'aria-flowto',
])

const EVENT_HANDLER_RE = /^on[A-Z]/

type EventHandler = (...args: unknown[]) => unknown

type RefCallback = (
  el: Element | ComponentPublicInstance | null,
  refs: Record<string, unknown>,
) => void

/**
 * WeakMap caches guarantee stable composed `ref` callback identity across renders,
 * preventing Vue 3 from invoking `oldRef(null)` + `newRef(el)` teardown/rebind cycles
 * whenever `composeProps` recomputes inside a `computed()`.
 */
const refSetterCache = new WeakMap<Ref<unknown>, RefCallback>()
const pairRefCache = new WeakMap<RefCallback, WeakMap<RefCallback, RefCallback>>()

function isEventHandlerKey(key: string): boolean {
  return EVENT_HANDLER_RE.test(key)
}

function toHandlers(value: unknown): EventHandler[] {
  if (typeof value === 'function')
    return [value as EventHandler]

  if (Array.isArray(value))
    return value.filter((fn): fn is EventHandler => typeof fn === 'function')

  return []
}

function isDefaultPrevented(args: unknown[]): boolean {
  const first = args[0]
  return Boolean(
    first
    && typeof first === 'object'
    && 'defaultPrevented' in first
    && (first as { defaultPrevented?: unknown }).defaultPrevented === true,
  )
}

function toRefCallback(target: VNodeRef): RefCallback | null {
  if (typeof target === 'function')
    return target as RefCallback

  if (isRef(target)) {
    let setter = refSetterCache.get(target)
    if (!setter) {
      setter = (el) => {
        target.value = el
      }
      refSetterCache.set(target, setter)
    }
    return setter
  }

  return null
}

function mergeTwoRefs(first: RefCallback, second: RefCallback): RefCallback {
  if (first === second)
    return first

  let inner = pairRefCache.get(first)
  if (!inner) {
    inner = new WeakMap()
    pairRefCache.set(first, inner)
  }

  let merged = inner.get(second)
  if (!merged) {
    merged = (el, refs) => {
      first(el, refs)
      second(el, refs)
    }
    inner.set(second, merged)
  }

  return merged
}

function composeRefs(refs: RefCallback[]): RefCallback {
  let acc = refs[0]!
  for (let i = 1; i < refs.length; i++)
    acc = mergeTwoRefs(acc, refs[i]!)
  return acc
}

function composeEventHandlers(handlers: EventHandler[]): EventHandler {
  if (handlers.length === 1)
    return handlers[0]!

  return (...args: unknown[]) => {
    for (const handler of handlers) {
      if (isDefaultPrevented(args))
        break
      handler(...args)
    }
  }
}

/** @internal */
export function mergeSpaceDelimited(values: string[]): string {
  const seen = new Set<string>()
  const tokens: string[] = []

  for (const raw of values) {
    for (const token of raw.trim().split(/\s+/)) {
      if (!token || seen.has(token))
        continue
      seen.add(token)
      tokens.push(token)
    }
  }

  return tokens.join(' ')
}

/**
 * Enhanced prop merger for trigger & polymorphic `#render` composition
 * (component-architecture.md §4.2).
 *
 * Extends Vue's `mergeProps` with:
 * 1. WeakMap-cached stable multi-`ref` fan-out (function refs and `Ref` objects).
 * 2. Deduplicated space-delimited ARIA attribute joining (`aria-describedby`, `aria-labelledby`, `aria-controls`, ...).
 * 3. Ordered `on*` event chaining that respects `event.preventDefault()` (pass consumer props before primitive props).
 */
export function composeProps(
  ...sources: Array<Record<string, unknown> | null | undefined>
): Record<string, unknown> {
  const rawRefs: VNodeRef[] = []
  const ariaBuckets = new Map<string, string[]>()
  const eventBuckets = new Map<string, EventHandler[]>()
  const baseSources: Record<string, unknown>[] = []

  for (const source of sources) {
    if (!source)
      continue

    const sanitized: Record<string, unknown> = {}

    for (const [key, value] of Object.entries(source)) {
      if (value === undefined)
        continue

      if (key === 'ref') {
        if (typeof value === 'function' || isRef(value))
          rawRefs.push(value as VNodeRef)
        continue
      }

      if (SPACE_DELIMITED_ARIA_KEYS.has(key) && typeof value === 'string') {
        const list = ariaBuckets.get(key)
        if (list)
          list.push(value)
        else
          ariaBuckets.set(key, [value])
        continue
      }

      if (isEventHandlerKey(key)) {
        const handlers = toHandlers(value)
        if (handlers.length > 0) {
          const list = eventBuckets.get(key)
          if (list)
            list.push(...handlers)
          else
            eventBuckets.set(key, [...handlers])
        }
        continue
      }

      sanitized[key] = value
    }

    baseSources.push(sanitized)
  }

  const merged: Record<string, unknown> = baseSources.length > 0
    ? mergeProps(...baseSources)
    : {}

  if (rawRefs.length === 1) {
    merged.ref = rawRefs[0]
  }
  else if (rawRefs.length > 1) {
    const callbacks: RefCallback[] = []
    for (const target of rawRefs) {
      const cb = toRefCallback(target)
      if (cb)
        callbacks.push(cb)
    }
    if (callbacks.length > 0)
      merged.ref = composeRefs(callbacks)
  }

  for (const [key, values] of ariaBuckets) {
    const joined = mergeSpaceDelimited(values)
    if (joined)
      merged[key] = joined
  }

  for (const [key, handlers] of eventBuckets)
    merged[key] = composeEventHandlers(handlers)

  return merged
}
