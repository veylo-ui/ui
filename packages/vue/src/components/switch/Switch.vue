<script setup lang="ts">
import type {
  SwitchEmits,
  SwitchExpose,
  SwitchProps,
  SwitchSlots,
  SwitchSlotState,
} from './switch.types'
import { useFieldControl } from '@ui-sdk/vue/field'
import { isDev, validateEnum } from '@veylo-ui/internal-shared'
import { computed, reactive, useAttrs, watchEffect } from 'vue'
import { useVariants } from '../../composables/use-variants'
import { COLORS, SIZES } from '../../types'
import { Polymorphic } from '../internal/polymorphic'
import { switchVariants } from './switch.variants'
import { useSwitch } from './use-switch'

defineOptions({
  name: 'Switch',
  inheritAttrs: false,
})

const props = withDefaults(defineProps<SwitchProps>(), {
  // Omit inheritable visual props (`size`, `color`) so future `SwitchGroup` / `ConfigProvider` can cascade cleanly.
  // Preserve all tri-state booleans as `undefined` so Vue never coerces omitted props to `false`
  // (prevents locking uncontrolled `v-model` and shadowing `<Field>` / `<fieldset disabled>`).
  modelValue: undefined,
  defaultValue: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
})

const emit = defineEmits<SwitchEmits>()
const slots = defineSlots<SwitchSlots>()
const attrs = useAttrs()
const field = useFieldControl()

// 1. Pure headless behavior (thin pass-through over @ui-sdk/core/switch + optional Field wiring)
const {
  rootBindings,
  thumbBindings,
  inputBindings,
  isChecked,
  isDisabled,
  isReadonly,
  isRequired,
  focus,
  blur,
} = useSwitch({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  disabled: () => (props.disabled || field?.disabled()
    ? true
    : props.disabled),
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name ?? field?.name(),
  value: () => props.value,
  form: () => props.form,
  attrs: () => attrs,
  onUpdateModelValue: value => emit('update:modelValue', value),
  onChange: (value, details) => emit('change', value, details),
})

// SFC-owned Field wiring: keeps `useSwitch` completely Field-agnostic with zero extra computed outside `<Field>`
const buttonBindings = field
  ? computed(() => field.props(rootBindings.value))
  : rootBindings

// 2. Explicit SFC view-layer boundary: map internal refs to public SwitchSlotState
const slotState: SwitchSlotState = reactive({
  checked: isChecked,
  disabled: isDisabled,
  readonly: isReadonly,
  required: isRequired,
})

// 3. Level-1 cached BEM variant classes (bound declaratively in <template> via `:class`)
const classes = useVariants(switchVariants, () => ({
  size: props.size,
  color: props.color,
}))

// 4. Dev-only diagnostics (tree-shaken in production builds)
if (isDev()) {
  watchEffect(() => {
    validateEnum('Switch', 'size', props.size, SIZES)
    validateEnum('Switch', 'color', props.color, COLORS)
  })
}

defineExpose<SwitchExpose>({
  focus,
  blur,
})
</script>

<template>
  <Polymorphic
    tag="button"
    :class="classes.root"
    :bindings="buttonBindings"
    :state="slotState"
    :render="slots.render"
  >
    <span
      class="switch__thumb"
      v-bind="thumbBindings"
    >
      <slot name="thumb" :state="slotState" />
    </span>
  </Polymorphic>
  <input v-bind="inputBindings">
</template>
