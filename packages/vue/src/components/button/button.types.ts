import type { VNode } from 'vue'
import type {
  Color,
  EventHandlers,
  EventProps,
  FocusableExpose,
  RenderSlotScope,
  Size,
  Variant,
} from '../../types'

export type ButtonType = 'button' | 'submit' | 'reset'

/** Button supports the full governed appearance variant set (hierarchy trio + material extensions). */
export type ButtonVariant = Extract<
  Variant,
  'primary' | 'secondary' | 'tertiary' | 'soft' | 'outline' | 'ghost'
>

export interface ButtonClickContext {
  /**
   * Opt-in async loading helper. Wrap a Promise or async factory inside `wait(...)`
   * to keep the button in its loading/pending state until the task settles.
   */
  readonly wait: <T>(task: Promise<T> | (() => Promise<T>)) => Promise<T>
}

export interface ButtonProps {
  /** Visual size preset. @default 'md' */
  size?: Size
  /** Visual appearance variant (self-contained with its own natural default colors). @default 'primary' */
  variant?: ButtonVariant
  /**
   * Optional semantic color override.
   * Leave `undefined` to use the active variant's natural default colors; pass `'default'` explicitly for neutral grayscale.
   */
  color?: Color
  /** Native HTML button type when rendered as `<button>`. @default 'button' */
  type?: ButtonType
  /** Disables interaction (inherits ancestor `<fieldset disabled>` as well). */
  disabled?: boolean
  /** Keeps the button focusable with `aria-disabled="true"` when disabled (e.g. for Tooltip explanations). */
  focusableWhenDisabled?: boolean
  /** Controlled loading state: shows spinner, blocks presses, preserves focus. @default false */
  loading?: boolean
  /** Expands inline size to fill parent container. @default false */
  fullWidth?: boolean
  /** Square icon-only layout (requires `aria-label` or `aria-labelledby`). @default false */
  iconOnly?: boolean
  /** Screen reader announcement if pending exceeds 1 second. @default 'Loading' */
  pendingAnnouncement?: string
}

export interface ButtonEmits {
  click: [event: MouseEvent, context: ButtonClickContext]
}

export type ButtonEvents = EventHandlers<ButtonEmits>
export type ButtonEventProps = EventProps<ButtonEmits>

/** Behavioral domain state of Button. */
export interface ButtonState {
  readonly disabled: boolean
  readonly loading: boolean
  readonly pending: boolean
}

/**
 * Public scoped-slot payload exposed by `<Button>` slots (`default`, `#start`, `#end`, `#spinner`, `#render`).
 * Kept distinct from `ButtonState` because component domain state and view-layer slot payloads are separate contracts.
 */
export type ButtonSlotState = ButtonState

export interface ButtonSlots {
  default?: (scope: { state: ButtonSlotState }) => VNode[]
  start?: (scope: { state: ButtonSlotState }) => VNode[]
  end?: (scope: { state: ButtonSlotState }) => VNode[]
  spinner?: (scope: { state: ButtonSlotState }) => VNode[]
  render?: (scope: RenderSlotScope<ButtonSlotState>) => VNode[]
}

export type ButtonExpose = FocusableExpose
