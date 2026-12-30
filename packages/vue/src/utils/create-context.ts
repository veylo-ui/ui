import type { InjectionKey } from 'vue'
import { getCurrentInstance, inject, provide } from 'vue'

export interface ContextConsumer<T extends object, Strict extends boolean = true> {
  (): Strict extends true ? T : T | undefined
  <F>(fallback: F): T | F
}

export type CreateContextReturn<T extends object, Strict extends boolean = true> = readonly [
  provide: (value: T) => T,
  useContext: ContextConsumer<T, Strict>,
  key: InjectionKey<T>,
]

/**
 * Internal Vue Context factory (component-architecture.md §6.4).
 *
 * Returns a `[provideXxx, useXxx, KEY]` tuple with compile-time `strict` inference:
 * - Keeps Context strictly as an immutable outer object with readonly `Ref`/`ComputedRef` fields
 *   (zero `proxyRefs` / `reactive` silent destructuring traps).
 * - Auto-detects the calling component's `defineOptions({ name })` in strict-mode errors.
 * - Supports an explicit `fallback` overload for dual-mode contexts (e.g. Toolbar).
 *
 * @internal
 */
export function createContext<T extends object>(providerName: string, strict?: true): CreateContextReturn<T, true>
export function createContext<T extends object>(providerName: string, strict: false): CreateContextReturn<T, false>
export function createContext<T extends object>(
  providerName: string,
  strict = true,
): CreateContextReturn<T, boolean> {
  const key: InjectionKey<T> = Symbol(`${providerName}Context`)

  function provideContext(value: T): T {
    provide(key, value)
    return value
  }

  function useContext(): T | undefined
  function useContext<F>(fallback: F): T | F
  function useContext<F>(...args: [] | [F]): T | F | undefined {
    const hasFallback = args.length > 0
    const context = inject(key, undefined)

    if (context !== undefined)
      return context

    if (hasFallback)
      return args[0]

    if (strict) {
      const callerName = getCurrentInstance()?.type.name
      const consumer = callerName
        ? `<${callerName}>`
        : 'This component'
      throw new Error(`[Veylo UI] ${consumer} must be used inside <${providerName}>.`)
    }

    return undefined
  }

  return [provideContext, useContext, key] as const
}
