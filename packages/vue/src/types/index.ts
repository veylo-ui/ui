/**
 * Shared public type contracts & unified low-hallucination vocabulary
 * (component-architecture.md §3.4 & §6.4).
 */

export const SIZES = ['sm', 'md', 'lg'] as const
export type Size = (typeof SIZES)[number]

/**
 * Governed appearance variant registry across the library.
 * - `primary`: MUST be implemented by any component exposing `variant`.
 * - `primary` / `secondary` / `tertiary`: SHOULD be implemented as the visual hierarchy trio.
 * - `soft` / `outline` / `ghost`: OPTIONAL material variants; components narrow via `Extract<Variant, ...>`.
 */
export const VARIANTS = [
  'primary',
  'secondary',
  'tertiary',
  'soft',
  'outline',
  'ghost',
] as const
export type Variant = (typeof VARIANTS)[number]

/**
 * Semantic color override registry:
 * - `default`: explicit neutral grayscale/surface color (`--default`), NOT an omitted-prop placeholder.
 * - `accent`: primary brand emphasis color (`--accent`).
 * - `success` / `warning` / `danger`: three business status colors (feedback APIs like `toast.info()` map visually to `--default`).
 *
 * Components leave `color` as `undefined` by default so each `.{component}--{variant}` defines its own natural default colors.
 */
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
