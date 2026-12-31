import type { VNode } from 'vue'
import type { Color, Orientation, Size } from '../../types'
import type { ButtonVariant } from '../button/button.types'

export interface ButtonGroupProps {
  /** Shared visual size preset propagated to descendant `Button`s (child prop overrides). */
  size?: Size
  /** Shared appearance variant propagated to descendant `Button`s (child prop overrides). */
  variant?: ButtonVariant
  /** Shared semantic color override propagated to descendant `Button`s (child prop overrides). */
  color?: Color
  /** Layout axis of buttons within the group (not inherited by nested `ButtonGroup`s). @default 'horizontal' */
  orientation?: Orientation
  /** Disables all descendant `Button`s and nested `ButtonGroup`s via logical OR (cannot be bypassed by children). */
  disabled?: boolean
  /** Stretches the group to fill parent inline width and propagates `fullWidth` to direct buttons (child `:full-width="false"` overrides). @default false */
  fullWidth?: boolean
  /** Shows automatic subtle hairlines between joined buttons. @default true */
  showSeparator?: boolean
}

/** Behavioral domain state of ButtonGroup. */
export interface ButtonGroupState {
  readonly orientation: Orientation
  readonly disabled: boolean
}

/**
 * Public scoped-slot payload exposed by `<ButtonGroup>`'s `default` slot.
 * Kept distinct from `ButtonGroupState` as the view-layer slot contract.
 */
export type ButtonGroupSlotState = ButtonGroupState

export interface ButtonGroupSlots {
  default?: (scope: { state: ButtonGroupSlotState }) => VNode[]
}
