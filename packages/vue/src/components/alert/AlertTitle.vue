<script setup lang="ts">
import type { AlertTitleSlots } from './alert.types'
import { useAlertContext } from './alert.context'

defineOptions({
  name: 'AlertTitle',
})

defineSlots<AlertTitleSlots>()

const { classes } = useAlertContext()
</script>

<template>
  <p
    data-slot="alert-title"
    :class="classes.title"
  >
    <slot />
  </p>
</template>
