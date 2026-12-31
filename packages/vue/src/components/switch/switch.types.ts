import type { VNode } from 'vue'
import type {
  Color,
  EventHandlers,
  EventProps,
  FocusableExpose,
  RenderSlotScope,
  Size,
} from '../../types'

/** Why a `<Switch>` checked change occurred (anti-corruption vocabulary over upstream reasons). */
export type SwitchChangeReason = 'press' | 'reset' | 'restore' | 'imperative'

/** Anti-corruption change details delivered as the 2nd argument of `@change`. */
export interface SwitchChangeDetails {
  /** Cause of the state transition (`'press'` for user click/Space, `'reset'` for native `form.reset()`, etc.). */
  readonly reason: SwitchChangeReason
  /** Cancels the pending toggle (prevents `update:modelValue` emission and keeps current state). */
  readonly cancel: () => void
}

export interface SwitchProps {
  /** Visual size preset. @default 'md' */
  size?: Size
  /**
   * Optional semantic color override for the checked track.
   * Leave `undefined` to use the default `--accent` checked track.
   */
  color?: Color
  /** Controlled checked value (`v-model`). Leave `undefined` for uncontrolled mode. */
  modelValue?: boolean
  /** Initial checked state when uncontrolled (also used as the reset target for native `form.reset()`). */
  defaultValue?: boolean
  /** Disables interaction and excludes the control from form submission (inherits `<fieldset disabled>` and `<Field disabled>`). */
  disabled?: boolean
  /** Keeps the switch focusable and included in form submissions while preventing user changes. */
  readonly?: boolean
  /** Marks the switch as required for native HTML form constraint validation. */
  required?: boolean
  /** Form field name submitted when checked (inherits from ancestor `<Field name>` if omitted). */
  name?: string
  /** Value submitted with native `<form>` when checked. @default 'on' */
  value?: string
  /** Associates the switch with an external `<form id="...">` elsewhere in the document. */
  form?: string
}

/** Single-source event map for `<Switch>`. */
export interface SwitchEmits {
  'update:modelValue': [value: boolean]
  'change': [value: boolean, details: SwitchChangeDetails]
}

export type SwitchEvents = EventHandlers<SwitchEmits>
export type SwitchEventProps = EventProps<SwitchEmits>

/** Behavioral domain state of Switch. */
export interface SwitchState {
  readonly checked: boolean
  readonly disabled: boolean
  readonly readonly: boolean
  readonly required: boolean
}

/** Public scoped-slot payload exposed by `<Switch>` slots (`#thumb`, `#render`). */
export type SwitchSlotState = SwitchState

export interface SwitchSlots {
  thumb?: (scope: { state: SwitchSlotState }) => VNode[]
  render?: (scope: RenderSlotScope<SwitchSlotState>) => VNode[]
}

export type SwitchExpose = FocusableExpose
