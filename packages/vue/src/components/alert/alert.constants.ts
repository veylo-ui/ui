import type { Component } from 'vue'
import type { Color } from '../../types'
import type { AlertVariant } from './alert.types'
import { DangerIcon, InfoIcon, SuccessIcon, WarningIcon } from '../../icons'

/** Supported appearance variants for `<Alert>` and `<AlertRoot>`. */
export const ALERT_VARIANTS: readonly AlertVariant[] = ['primary', 'soft', 'outline'] as const

/**
 * Default ARIA live-region role per semantic color (assertive `alert` for warning/danger, polite `status` otherwise).
 * Used as a direct O(1) dictionary lookup in templates without extra `computed` overhead.
 *
 * @internal
 */
export const ALERT_ROLES: Readonly<Record<Color, 'alert' | 'status'>> = {
  default: 'status',
  accent: 'status',
  success: 'status',
  warning: 'alert',
  danger: 'alert',
}

/**
 * Default status icon component per semantic color for `<AlertIndicator>`.
 * Used as a direct O(1) dictionary lookup in templates without extra `computed` overhead.
 *
 * @internal
 */
export const ALERT_INDICATOR_ICONS: Readonly<Record<Color, Component>> = {
  default: InfoIcon,
  accent: InfoIcon,
  success: SuccessIcon,
  warning: WarningIcon,
  danger: DangerIcon,
}
