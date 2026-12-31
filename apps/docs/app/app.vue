<script setup lang="ts">
import { ref } from 'vue'

const theme = ref<'light' | 'dark'>('light')
const dir = ref<'ltr' | 'rtl'>('ltr')

function toggleTheme() {
  theme.value = theme.value === 'light'
    ? 'dark'
    : 'light'
}

function toggleDir() {
  dir.value = dir.value === 'ltr'
    ? 'rtl'
    : 'ltr'
}
</script>

<template>
  <div
    :data-theme="theme"
    :dir="dir"
    class="min-h-screen bg-background text-foreground transition-colors"
  >
    <header class="border-b border-border bg-surface">
      <div class="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
        <div class="flex items-center gap-4">
          <NuxtLink to="/" class="text-sm font-semibold tracking-tight">
            Veylo UI · Phase 0 Harness
          </NuxtLink>
          <NuxtLink to="/components/alert" class="text-xs font-medium text-muted hover:text-foreground">
            Alert
          </NuxtLink>
          <NuxtLink to="/components/button" class="text-xs font-medium text-muted hover:text-foreground">
            Button
          </NuxtLink>
          <NuxtLink to="/components/button-group" class="text-xs font-medium text-muted hover:text-foreground">
            ButtonGroup
          </NuxtLink>
          <NuxtLink to="/components/switch" class="text-xs font-medium text-muted hover:text-foreground">
            Switch
          </NuxtLink>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="focus-ring rounded-md border border-border bg-surface-secondary px-3 py-1.5 text-xs font-medium text-surface-foreground"
            @click="toggleTheme"
          >
            Theme: {{ theme }}
          </button>
          <button
            type="button"
            class="focus-ring rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground"
            @click="toggleDir"
          >
            Dir: {{ dir.toUpperCase() }}
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-4xl px-6 py-10">
      <NuxtPage />
    </main>
  </div>
</template>
