import type { FunctionalComponent, MaybeRefOrGetter } from 'vue'

/**
 * Shared public type contracts & unified low-hallucination vocabulary
 * (component-architecture.md §3.4 & §6.4).
 */

/** Short canonical alias for reactive composable inputs (`T | Ref<T> | () => T`). */
export type Source<T> = MaybeRefOrGetter<T>

/**
 * Canonical dictionary type for DOM attributes, ARIA props, and event listeners
 * bound via `v-bind` across `#render`, `useSlot`, `composeProps`, and headless composables.
 */
export type ElementAttrs = Record<string, unknown>

/**
 * Unified scoped-slot payload for `#render` polymorphism across all components.
 * `Props` defaults to `ElementAttrs` so `v-bind="props"` stays conflict-free
 * across arbitrary target tags (`<a>`, `<NuxtLink>`, custom single-root components).
 */
export interface RenderSlotScope<
  State = Record<string, never>,
  Props extends ElementAttrs = ElementAttrs,
> {
  props: Props
  state: State
  children: FunctionalComponent
}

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

export const ORIENTATIONS = ['horizontal', 'vertical'] as const
export type Orientation = (typeof ORIENTATIONS)[number]

export type Direction = 'ltr' | 'rtl'

/**
 * Single-source emits dictionary derivation:
 * Component `XxxEmits` map -> `EventHandlers<XxxEmits>` (callbacks) & `EventProps<XxxEmits>` (`on*` props).
 */
export type EventHandlers<E extends { [K in keyof E]: unknown[] }> = {
  [K in keyof E]: (...args: E[K]) => void
}

export type EventProps<E extends { [K in keyof E]: unknown[] }> = {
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
