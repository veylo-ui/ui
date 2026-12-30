import type { ComputedRef, Ref } from 'vue'
import type { Color, Size } from '../../types'
import type { ButtonVariant } from '../button/button.types'
import { createContext } from '../../utils/create-context'

/**
 * Internal immutable context shared from `ButtonGroup` to descendant `Button`s and nested `ButtonGroup`s
 * (component-architecture.md §6.4: immutable outer object + readonly Ref/ComputedRef fields).
 *
 * @internal
 */
export interface ButtonGroupContext {
  readonly size: ComputedRef<Size | undefined>
  readonly variant: ComputedRef<ButtonVariant | undefined>
  readonly color: ComputedRef<Color | undefined>
  readonly disabled: ComputedRef<boolean | undefined>
  readonly fullWidth: Readonly<Ref<boolean>>
}

/** @internal */
export const [
  provideButtonGroupContext,
  useButtonGroupContext,
  BUTTON_GROUP_CONTEXT_KEY,
] = createContext<ButtonGroupContext>('ButtonGroup', false)
