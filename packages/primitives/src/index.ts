/**
 * @veylo-ui/primitives
 *
 * Pure TypeScript, zero-Vue headless state machines built on `@ui-sdk/core`
 * `definePrimitive` (e.g. Conversation sticky-scroll, Reasoning auto-collapse,
 * and enterprise primitives missing from upstream).
 */

export interface PrimitiveMetadata {
  readonly name: string
  readonly slots: readonly string[]
}

export function definePrimitiveMeta<const T extends PrimitiveMetadata>(meta: T): T {
  return meta
}
