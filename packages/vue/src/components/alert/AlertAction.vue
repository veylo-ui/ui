<script setup lang="ts">
import type { AlertActionSlots } from './alert.types'
import { useAlertContext } from './alert.context'

defineOptions({
  name: 'AlertAction',
})

defineSlots<AlertActionSlots>()

const { classes } = useAlertContext()
</script>

<template>
  <div
    data-slot="alert-action"
    :class="classes.action"
  >
    <slot />
  </div>
</template>
