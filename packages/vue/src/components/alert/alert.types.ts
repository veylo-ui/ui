import type { HTMLAttributes, VNode } from 'vue'
import type {
  Color,
  EventHandlers,
  EventProps,
  FocusableExpose,
  RenderSlotScope,
  Variant,
} from '../../types'

/** Appearance variants supported by Alert & AlertRoot. */
export type AlertVariant = Extract<Variant, 'primary' | 'soft' | 'outline'>

/** Named style slots customizable via `Alert`'s `slotClasses` prop. */
export type AlertSlot = 'root' | 'indicator' | 'title' | 'description' | 'action' | 'close'

/** Per-slot custom class map for the convenient `<Alert>` wrapper. */
export type AlertSlotClasses = Partial<Record<AlertSlot, HTMLAttributes['class']>>

/** Props for the compound `<AlertRoot>` container. */
export interface AlertRootProps {
  /** Surface appearance variant. @default 'primary' */
  variant?: AlertVariant
  /** Optional semantic color override (omitted by default so `.alert--{variant}` owns its natural colors). */
  color?: Color
}

/** Props for the convenient `<Alert>` peer root (flat assembly over compound subparts, zero `<AlertRoot>` nesting). */
export interface AlertProps extends AlertRootProps {
  /** Optional heading text rendered inside `<AlertTitle>` (overridden by `#title` slot). */
  title?: string
  /** Optional body text rendered inside `<AlertDescription>` (overridden by `#default` slot). */
  description?: string
  /** Renders the built-in `<AlertClose>` button and emits `@close` on click. @default false */
  closable?: boolean
  /** Shows the leading `<AlertIndicator>` status icon. @default true */
  showIndicator?: boolean
  /** Accessible label applied to `<AlertClose>` when `closable` is enabled. @default 'Close' */
  closeLabel?: string
  /** Per-slot external class overrides forwarded directly onto the underlying subparts. */
  slotClasses?: AlertSlotClasses
}

/** Single-source event map for `<Alert>`. */
export interface AlertEmits {
  close: [event: MouseEvent]
}

export type AlertEvents = EventHandlers<AlertEmits>
export type AlertEventProps = EventProps<AlertEmits>

export interface AlertRootSlots {
  default?: () => VNode[]
}

export interface AlertIndicatorSlots {
  default?: () => VNode[]
}

export interface AlertTitleSlots {
  default?: () => VNode[]
}

export interface AlertDescriptionSlots {
  default?: () => VNode[]
}

export interface AlertActionSlots {
  default?: () => VNode[]
}

export interface AlertSlots {
  indicator?: () => VNode[]
  title?: () => VNode[]
  default?: () => VNode[]
  action?: () => VNode[]
  close?: () => VNode[]
}

/** Props for the `<AlertClose>` sibling headless micro-control (powered by `useButton`). */
export interface AlertCloseProps {
  /** Disables interaction on the close trigger. */
  disabled?: boolean
  /** Keeps the disabled close trigger keyboard-focusable for screen readers. */
  focusableWhenDisabled?: boolean
  /** Default accessible label when neither `aria-label` nor `aria-labelledby` is provided. @default 'Close' */
  label?: string
}

export interface AlertCloseEmits {
  click: [event: MouseEvent]
}

export type AlertCloseEvents = EventHandlers<AlertCloseEmits>
export type AlertCloseEventProps = EventProps<AlertCloseEmits>

export interface AlertCloseState {
  readonly disabled: boolean
}

export type AlertCloseSlotState = AlertCloseState

export interface AlertCloseSlots {
  default?: (scope: { state: AlertCloseSlotState }) => VNode[]
  render?: (scope: RenderSlotScope<AlertCloseSlotState>) => VNode[]
}

export type AlertCloseExpose = FocusableExpose
