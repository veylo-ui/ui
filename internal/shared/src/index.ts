/**
 * Pure stateless internal helpers shared across workspace packages.
 *
 * IMPORTANT: Per engineering-roadmap.md §1.1, this private package MUST NEVER
 * declare cross-package runtime `Symbol` injection keys. All shared runtime
 * `Symbol` keys live exclusively in `@veylo-ui/vue`.
 */

export const isClient: boolean = typeof window !== 'undefined' && typeof document !== 'undefined'

export function noop(): void {}

export function isDefined<T>(value: T | undefined | null): value is T {
  return value !== undefined && value !== null
}

export function warnDev(component: string, message: string, fix?: string): void {
  if (typeof globalThis !== 'undefined' && (globalThis as { __DEV__?: boolean }).__DEV__ === false)
    return

  const suffix = fix
    ? `\nFix: ${fix}`
    : ''
  console.warn(`[Veylo UI][${component}] ${message}${suffix}`)
}
