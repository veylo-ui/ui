<script setup lang="ts">
import type {
  ButtonGroupProps,
  ButtonGroupSlots,
  ButtonGroupSlotState,
} from './button-group.types'
import { dataAttr, isDev, validateEnum } from '@veylo-ui/internal-shared'
import { computed, reactive, toRef, watchEffect } from 'vue'
import { useVariants } from '../../composables/use-variants'
import { COLORS, ORIENTATIONS, SIZES, VARIANTS } from '../../types'
import { provideButtonGroupContext, useButtonGroupContext } from './button-group.context'
import { buttonGroupVariants } from './button-group.variants'

defineOptions({
  name: 'ButtonGroup',
})

const props = withDefaults(defineProps<ButtonGroupProps>(), {
  orientation: 'horizontal',
  // Preserve tri-state boolean as `undefined` (prevents Vue Boolean casting from shadowing outer group / `<fieldset disabled>`)
  disabled: undefined,
  fullWidth: false,
  showSeparator: true,
})

defineSlots<ButtonGroupSlots>()

// 1. SFC-owned Context cascade (visual props follow nearest override; `disabled` follows logical OR;
//    `orientation` & `fullWidth` stay scoped to this group)
const parentGroup = useButtonGroupContext()

const resolvedSize = computed(() => props.size ?? parentGroup?.size.value)
const resolvedVariant = computed(() => props.variant ?? parentGroup?.variant.value)
const resolvedColor = computed(() => props.color ?? parentGroup?.color.value)
const resolvedDisabled = computed(() =>
  props.disabled || parentGroup?.disabled.value
    ? true
    : props.disabled,
)
const isDisabled = computed(() => Boolean(resolvedDisabled.value))

provideButtonGroupContext({
  size: resolvedSize,
  variant: resolvedVariant,
  color: resolvedColor,
  disabled: resolvedDisabled,
  fullWidth: toRef(props, 'fullWidth'),
})

// 2. Explicit SFC view-layer boundary: map refs to public ButtonGroupSlotState (zero extra computed for `orientation`)
const slotState: ButtonGroupSlotState = reactive({
  orientation: toRef(props, 'orientation'),
  disabled: isDisabled,
})

// 3. Level-1 cached BEM variant classes (bound declaratively in <template> via `:class`)
const classes = useVariants(buttonGroupVariants, () => ({
  orientation: props.orientation,
  fullWidth: props.fullWidth,
  showSeparator: props.showSeparator,
}))

// 4. Dev-only diagnostics (tree-shaken in production builds)
if (isDev()) {
  watchEffect(() => {
    validateEnum('ButtonGroup', 'size', props.size, SIZES)
    validateEnum('ButtonGroup', 'variant', props.variant, VARIANTS)
    validateEnum('ButtonGroup', 'color', props.color, COLORS)
    validateEnum('ButtonGroup', 'orientation', props.orientation, ORIENTATIONS)
  })
}
</script>

<template>
  <div
    role="group"
    data-slot="button-group"
    :data-orientation="orientation"
    :data-disabled="dataAttr(isDisabled)"
    :class="classes.root"
  >
    <slot :state="slotState" />
  </div>
</template>
