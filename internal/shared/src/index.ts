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

export function isDev(): boolean {
  return typeof globalThis === 'undefined' || (globalThis as { __DEV__?: boolean }).__DEV__ !== false
}

/** Converts a truthy condition into an HTML presence data attribute (`""`), or `undefined` to omit. */
export function dataAttr(condition: unknown): '' | undefined {
  return condition
    ? ''
    : undefined
}

/** Converts a truthy condition into an ARIA boolean string (`"true"`), or `undefined` to omit. */
export function ariaAttr(condition: unknown): 'true' | undefined {
  return condition
    ? 'true'
    : undefined
}

export function warnDev(component: string, message: string, fix?: string): void {
  if (!isDev())
    return

  const suffix = fix
    ? `\nFix: ${fix}`
    : ''
  console.warn(`[Veylo UI][${component}] ${message}${suffix}`)
}

/**
 * Dev-only runtime enum guard backed by `as const` canonical arrays.
 * Skips `undefined` values cleanly so omitted optional props never trigger false warnings.
 */
export function validateEnum<T extends string>(
  component: string,
  propName: string,
  value: unknown,
  allowed: readonly T[],
): void {
  if (!isDev() || value === undefined)
    return

  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    warnDev(
      component,
      `Invalid \`${propName}\` value "${String(value)}". Expected one of: ${allowed.join(', ')}.`,
      `Use a valid \`${propName}\` value from the canonical vocabulary.`,
    )
  }
}
