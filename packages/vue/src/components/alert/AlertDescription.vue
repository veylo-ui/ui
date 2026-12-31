<script setup lang="ts">
import type { AlertDescriptionSlots } from './alert.types'
import { useAlertContext } from './alert.context'

defineOptions({
  name: 'AlertDescription',
})

defineSlots<AlertDescriptionSlots>()

const { classes } = useAlertContext()
</script>

<template>
  <div
    data-slot="alert-description"
    :class="classes.description"
  >
    <slot />
  </div>
</template>
