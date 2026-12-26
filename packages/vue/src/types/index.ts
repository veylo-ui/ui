/**
 * Shared public type contracts & unified low-hallucination vocabulary
 * (component-architecture.md §3.4 & §6.4).
 */

export const SIZES = ['sm', 'md', 'lg'] as const
export type Size = (typeof SIZES)[number]

export const VARIANTS = [
  'primary',
  'secondary',
  'tertiary',
  'soft',
  'outline',
  'ghost',
] as const
export type Variant = (typeof VARIANTS)[number]

/** Neutral baseline (`default`), primary brand emphasis (`accent`), and three status intents (`success`, `warning`, `danger`). */
export const COLORS = [
  'default',
  'accent',
  'success',
  'warning',
  'danger',
] as const
export type Color = (typeof COLORS)[number]

export type Direction = 'ltr' | 'rtl'

/**
 * Single-source event dictionary derivation:
 * Component emits map -> `ComponentEvents` (callbacks) & `ComponentEventProps` (`on*` props).
 */
export type EventHandlers<E extends Record<string, unknown[]>> = {
  [K in keyof E]: (...args: E[K]) => void
}

export type EventProps<E extends Record<string, unknown[]>> = {
  [K in keyof E as `on${Capitalize<string & K>}`]?: (...args: E[K]) => void
}

/** Shared type-level event & expose contracts (no runtime string constants). */
export interface FocusableEvents {
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}

export interface OpenableEvents {
  'update:open': [open: boolean]
  'open': []
  'close': []
}

export interface FocusableExpose {
  focus: () => void
  blur: () => void
}

export interface OverlayExpose {
  open: () => void
  close: () => void
}
