import type { ComputedRef, Ref } from 'vue'
import type { VariantSlotClasses } from '../../composables/use-variants'
import type { Color } from '../../types'
import type { alertVariants } from './alert.variants'
import { createContext } from '../../utils/create-context'

export type AlertVariantClasses = VariantSlotClasses<typeof alertVariants>

/**
 * Internal readonly-Ref context shared from peer roots (`<Alert>` / `<AlertRoot>`)
 * to compound Alert subparts. Kept private in `*.context.ts`.
 *
 * @internal
 */
export interface AlertContext {
  color: Readonly<Ref<Color | undefined>>
  classes: ComputedRef<AlertVariantClasses>
}

export const [provideAlertContext, useAlertContext, ALERT_CONTEXT_KEY] = createContext<AlertContext>(
  'AlertRoot',
  true,
)
