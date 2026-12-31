<script setup lang="ts">
import type { AlertEmits, AlertProps, AlertSlots } from './alert.types'
import { isDev, validateEnum } from '@veylo-ui/internal-shared'
import { toRef, watchEffect } from 'vue'
import { useVariants } from '../../composables/use-variants'
import { COLORS } from '../../types'
import { ALERT_ROLES, ALERT_VARIANTS } from './alert.constants'
import { provideAlertContext } from './alert.context'
import { alertVariants } from './alert.variants'
import AlertAction from './AlertAction.vue'
import AlertClose from './AlertClose.vue'
import AlertDescription from './AlertDescription.vue'
import AlertIndicator from './AlertIndicator.vue'
import AlertTitle from './AlertTitle.vue'

defineOptions({
  name: 'Alert',
})

const props = withDefaults(defineProps<AlertProps>(), {
  variant: 'primary',
  closable: false,
  showIndicator: true,
  closeLabel: 'Close',
})

const emit = defineEmits<AlertEmits>()
const slots = defineSlots<AlertSlots>()

// 1. Peer dual-track root (renders single root `<div>` directly without nesting `<AlertRoot>`)
const classes = useVariants(alertVariants, () => ({
  variant: props.variant,
  color: props.color,
}))

// 2. SFC-owned strict Context provision shared with all composed compound subparts
provideAlertContext({
  color: toRef(props, 'color'),
  classes,
})

// 3. Dev-only diagnostics (tree-shaken in production builds)
if (isDev()) {
  watchEffect(() => {
    validateEnum('Alert', 'variant', props.variant, ALERT_VARIANTS)
    validateEnum('Alert', 'color', props.color, COLORS)
  })
}
</script>

<template>
  <div
    :role="ALERT_ROLES[color ?? 'default'] ?? 'status'"
    data-slot="alert"
    :class="[classes.root, slotClasses?.root]"
  >
    <AlertIndicator
      v-if="showIndicator"
      :class="slotClasses?.indicator"
    >
      <template v-if="slots.indicator" #default>
        <slot name="indicator" />
      </template>
    </AlertIndicator>

    <AlertTitle
      v-if="slots.title || title"
      :class="slotClasses?.title"
    >
      <slot name="title">
        {{ title }}
      </slot>
    </AlertTitle>

    <AlertDescription
      v-if="slots.default || description"
      :class="slotClasses?.description"
    >
      <slot>
        {{ description }}
      </slot>
    </AlertDescription>

    <AlertAction
      v-if="slots.action"
      :class="slotClasses?.action"
    >
      <slot name="action" />
    </AlertAction>

    <AlertClose
      v-if="closable"
      :label="closeLabel"
      :class="slotClasses?.close"
      @click="emit('close', $event)"
    >
      <template v-if="slots.close" #default>
        <slot name="close" />
      </template>
    </AlertClose>
  </div>
</template>
