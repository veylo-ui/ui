<script setup lang="ts">
import type { ButtonEmits, ButtonExpose, ButtonProps, ButtonSlots, ButtonSlotState } from './button.types'
import { isDev, validateEnum, warnDev } from '@veylo-ui/internal-shared'
import { reactive, useAttrs, watchEffect } from 'vue'
import { useVariants } from '../../composables/use-variants'
import { SpinnerIcon } from '../../icons'
import { COLORS, SIZES, VARIANTS } from '../../types'
import { Polymorphic } from '../internal/polymorphic'
import { buttonVariants } from './button.variants'
import { useButton } from './use-button'

defineOptions({
  name: 'Button',
  inheritAttrs: false,
})

const props = withDefaults(defineProps<ButtonProps>(), {
  size: 'md',
  variant: 'primary',
  color: undefined,
  type: 'button',
  disabled: undefined,
  focusableWhenDisabled: undefined,
  loading: false,
  fullWidth: false,
  iconOnly: false,
  pendingAnnouncement: 'Loading',
})

const emit = defineEmits<ButtonEmits>()
const slots = defineSlots<ButtonSlots>()
const attrs = useAttrs()

// 1. Pure headless behavior (flat return: top-level ComputedRefs auto-unwrap in <template>)
const { rootBindings, isDisabled, isLoading, isPending, focus, blur } = useButton({
  type: () => props.type,
  disabled: () => props.disabled,
  focusableWhenDisabled: () => props.focusableWhenDisabled,
  loading: () => props.loading,
  pendingAnnouncement: () => props.pendingAnnouncement,
  attrs: () => attrs,
  onClick: (event, context) => emit('click', event, context),
})

// Explicit SFC view-layer boundary: map internal refs to public ButtonSlotState (lazy, zero extra computed)
const slotState: ButtonSlotState = reactive({
  disabled: isDisabled,
  loading: isLoading,
  pending: isPending,
})

// 2. Level-1 cached BEM variant classes (bound declaratively in <template> via `:class`)
const classes = useVariants(buttonVariants, () => ({
  size: props.size,
  variant: props.variant,
  color: props.color,
  fullWidth: props.fullWidth || undefined,
  iconOnly: props.iconOnly || undefined,
}))

// 3. Dev-only diagnostics (tree-shaken in production builds)
if (isDev()) {
  watchEffect(() => {
    validateEnum('Button', 'size', props.size, SIZES)
    validateEnum('Button', 'variant', props.variant, VARIANTS)
    validateEnum('Button', 'color', props.color, COLORS)

    if (props.iconOnly) {
      const hasLabel = Boolean(attrs['aria-label'] || attrs['aria-labelledby'] || attrs.title)
      if (!hasLabel) {
        warnDev(
          'Button',
          'An `iconOnly` Button must have an accessible name.',
          'Provide `aria-label` or `aria-labelledby` on `<Button icon-only aria-label="...">`.',
        )
      }
    }
  })
}

defineExpose<ButtonExpose>({
  focus,
  blur,
})
</script>

<template>
  <Polymorphic
    tag="button"
    :class="classes.root"
    :bindings="rootBindings"
    :state="slotState"
    :render="slots.render"
  >
    <span
      v-if="isLoading"
      class="button__spinner"
      data-slot="button-spinner"
    >
      <slot name="spinner" :state="slotState">
        <SpinnerIcon />
      </slot>
    </span>
    <span
      v-else-if="slots.start"
      class="button__start"
      data-slot="button-start"
    >
      <slot name="start" :state="slotState" />
    </span>
    <span
      v-if="slots.default && !(props.iconOnly && isLoading)"
      class="button__content"
      data-slot="button-content"
    >
      <slot :state="slotState" />
    </span>
    <span
      v-if="slots.end"
      class="button__end"
      data-slot="button-end"
    >
      <slot name="end" :state="slotState" />
    </span>
  </Polymorphic>
</template>
