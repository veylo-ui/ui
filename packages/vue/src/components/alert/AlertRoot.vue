<script setup lang="ts">
import type { AlertRootProps, AlertRootSlots } from './alert.types'
import { isDev, validateEnum } from '@veylo-ui/internal-shared'
import { toRef, watchEffect } from 'vue'
import { useVariants } from '../../composables/use-variants'
import { COLORS } from '../../types'
import { ALERT_ROLES, ALERT_VARIANTS } from './alert.constants'
import { provideAlertContext } from './alert.context'
import { alertVariants } from './alert.variants'

defineOptions({
  name: 'AlertRoot',
})

const props = withDefaults(defineProps<AlertRootProps>(), {
  variant: 'primary',
})

defineSlots<AlertRootSlots>()

// 1. Level-1 cached multi-slot BEM classes (shared with all compound subparts via strict AlertContext)
const classes = useVariants(alertVariants, () => ({
  variant: props.variant,
  color: props.color,
}))

// 2. SFC-owned strict Context provision (peer root: zero nesting with `<Alert>`)
provideAlertContext({
  color: toRef(props, 'color'),
  classes,
})

// 3. Dev-only diagnostics (tree-shaken in production builds)
if (isDev()) {
  watchEffect(() => {
    validateEnum('AlertRoot', 'variant', props.variant, ALERT_VARIANTS)
    validateEnum('AlertRoot', 'color', props.color, COLORS)
  })
}
</script>

<template>
  <div
    :role="ALERT_ROLES[color ?? 'default'] ?? 'status'"
    data-slot="alert"
    :class="classes.root"
  >
    <slot />
  </div>
</template>
