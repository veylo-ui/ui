import type { ComputedRef } from 'vue'
import type { ElementAttrs, Source } from '../../types'
import type { SwitchChangeDetails } from './switch.types'
import { switchPrimitive } from '@ui-sdk/core/switch'
import { usePrimitive } from '@ui-sdk/vue/primitive'
import { computed, toValue } from 'vue'
import { useElementRef } from '../../composables/use-element-ref'
import { useSlot } from '../../composables/use-slot'

export interface UseSwitchOptions {
  // 1. Reactive inputs
  modelValue?: Source<boolean | undefined>
  defaultValue?: Source<boolean | undefined>
  disabled?: Source<boolean | undefined>
  readonly?: Source<boolean | undefined>
  required?: Source<boolean | undefined>
  name?: Source<string | undefined>
  value?: Source<string | undefined>
  form?: Source<string | undefined>
  /** Optional consumer attrs forwarded directly into `@ui-sdk` `handle.slot` (`takeOwnId` & `yieldToAuthor`). */
  attrs?: Source<ElementAttrs | undefined>

  // 2. Pure TS callbacks
  onUpdateModelValue?: (value: boolean) => void
  onChange?: (value: boolean, details: SwitchChangeDetails) => void
}

export interface UseSwitchReturn {
  rootBindings: ComputedRef<ElementAttrs>
  thumbBindings: ComputedRef<ElementAttrs>
  inputBindings: ComputedRef<ElementAttrs>
  isChecked: ComputedRef<boolean>
  isDisabled: ComputedRef<boolean>
  isReadonly: ComputedRef<boolean>
  isRequired: ComputedRef<boolean>
  focus: () => void
  blur: () => void
}

/**
 * Internal pure-behavior Switch composable (component-architecture.md §2.1 & §6.2).
 *
 * Thin pass-through over `@ui-sdk/core/switch` (single source of truth for controlled/uncontrolled
 * state, hidden native `<input type="checkbox">` form submission, and `form.reset()`).
 */
export function useSwitch(options: UseSwitchOptions = {}): UseSwitchReturn {
  // 1. Private element ref
  const [el, setEl] = useElementRef<HTMLElement>()

  // 2. @ui-sdk switch primitive (single truth for controlled/uncontrolled + native form.reset())
  const handle = usePrimitive(switchPrimitive, () => ({
    checked: toValue(options.modelValue),
    defaultChecked: toValue(options.defaultValue),
    disabled: toValue(options.disabled),
    readOnly: toValue(options.readonly),
    required: toValue(options.required),
    name: toValue(options.name),
    value: toValue(options.value),
    form: toValue(options.form),
    onCheckedChange(next, details) {
      options.onChange?.(next, {
        reason: details.reason,
        cancel: () => details.cancel(),
      })
      if (details.canceled)
        return
      options.onUpdateModelValue?.(next)
    },
  }))

  // 3. Derived reactive states
  const isChecked = computed(() => Boolean(handle.state.checked))
  const isDisabled = computed(() => handle.state.disabled)
  const isReadonly = computed(() => handle.state.readOnly)
  const isRequired = computed(() => handle.state.required)

  // 4. Slot bindings (all `@ui-sdk` slots uniformly go through `useSlot`; 2-arg calls take zero-overhead fast path)
  const rootBindings = useSlot(handle, 'root', () => ({
    attrs: toValue(options.attrs),
    extend: {
      ref: setEl,
    },
  }))
  const thumbBindings = useSlot(handle, 'thumb')
  const inputBindings = useSlot(handle, 'input')

  // 5. Imperative actions
  function focus(): void {
    el.value?.focus()
  }

  function blur(): void {
    el.value?.blur()
  }

  // 6. Flat return
  return {
    rootBindings,
    thumbBindings,
    inputBindings,
    isChecked,
    isDisabled,
    isReadonly,
    isRequired,
    focus,
    blur,
  }
}
