<script setup lang="ts">
import type { ElementAttrs } from '../../types'
import type {
  AlertCloseEmits,
  AlertCloseExpose,
  AlertCloseProps,
  AlertCloseSlots,
  AlertCloseSlotState,
} from './alert.types'
import { computed, reactive, useAttrs } from 'vue'
import { CloseIcon } from '../../icons'
import { useButton } from '../button/use-button'
import { Polymorphic } from '../internal/polymorphic'
import { useAlertContext } from './alert.context'

defineOptions({
  name: 'AlertClose',
  inheritAttrs: false,
})

const props = withDefaults(defineProps<AlertCloseProps>(), {
  // Preserve tri-state booleans as `undefined` (prevents Vue Boolean casting from shadowing `<fieldset disabled>`)
  disabled: undefined,
  focusableWhenDisabled: undefined,
  label: 'Close',
})

const emit = defineEmits<AlertCloseEmits>()
const slots = defineSlots<AlertCloseSlots>()
const attrs = useAttrs()

// Strict AlertContext guard + shared multi-slot class (zero `ButtonGroupContext` leakage)
const { classes } = useAlertContext()

// Sibling headless micro-control: reuses `useButton` directly (no `closeAttrs` copy needed)
const { rootBindings, isDisabled, focus, blur } = useButton({
  type: () => 'button',
  disabled: () => props.disabled,
  focusableWhenDisabled: () => props.focusableWhenDisabled,
  attrs: () => attrs,
  onClick: event => emit('click', event),
})

const closeBindings = computed<ElementAttrs>(() => {
  const base = rootBindings.value
  return {
    ...base,
    'data-slot': 'alert-close',
    ...(!base['aria-label'] && !base['aria-labelledby'] && { 'aria-label': props.label }),
  }
})

const slotState: AlertCloseSlotState = reactive({
  disabled: isDisabled,
})

defineExpose<AlertCloseExpose>({
  focus,
  blur,
})
</script>

<template>
  <Polymorphic
    tag="button"
    :class="classes.close"
    :bindings="closeBindings"
    :state="slotState"
    :render="slots.render"
  >
    <slot :state="slotState">
      <CloseIcon data-slot="alert-close-icon" />
    </slot>
  </Polymorphic>
</template>
