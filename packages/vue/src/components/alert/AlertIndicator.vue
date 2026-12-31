<script setup lang="ts">
import type { AlertIndicatorSlots } from './alert.types'
import { InfoIcon } from '../../icons'
import { ALERT_INDICATOR_ICONS } from './alert.constants'
import { useAlertContext } from './alert.context'

defineOptions({
  name: 'AlertIndicator',
})

defineSlots<AlertIndicatorSlots>()

const { color, classes } = useAlertContext()
</script>

<template>
  <div
    data-slot="alert-indicator"
    :class="classes.indicator"
  >
    <slot>
      <component
        :is="ALERT_INDICATOR_ICONS[color ?? 'default'] ?? InfoIcon"
        data-slot="alert-default-icon"
      />
    </slot>
  </div>
</template>
