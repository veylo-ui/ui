<script setup lang="ts">
import type { ButtonClickContext } from '@veylo-ui/vue'
import { COLORS, SIZES, VARIANTS } from '@veylo-ui/vue'
import { ref } from 'vue'

defineOptions({
  name: 'ButtonDocsPage',
})

const clickCount = ref(0)
const controlledLoading = ref(false)

function simulateRequest(ms = 900) {
  return new Promise<void>(resolve => setTimeout(resolve, ms))
}

function handleOptInAsync(_event: MouseEvent, { wait }: ButtonClickContext) {
  void wait(async () => {
    await simulateRequest()
    clickCount.value += 1
  })
}
</script>

<template>
  <div class="space-y-8 rounded-xl border border-border p-8 shadow-surface">
    <div class="space-y-1">
      <h1 class="text-2xl font-semibold tracking-tight">
        Button
      </h1>
      <p class="text-sm text-muted">
        First touchstone component — flat <code>@ui-sdk/core/button</code> primitive, self-contained variants (omitted <code>color</code>), opt-in <code>wait()</code> loading, logical <code>#start</code> / <code>#end</code> slots, and <code>#render</code> polymorphism.
      </p>
    </div>

    <!-- Self-contained Variants (no `color` prop passed) -->
    <section class="space-y-4">
      <h2 class="text-sm font-semibold text-muted">
        Self-Contained Variants (omitted <code>color</code>)
      </h2>
      <div class="flex flex-wrap items-center gap-3">
        <Button
          v-for="variant in VARIANTS"
          :key="variant"
          :variant="variant"
        >
          {{ variant }}
        </Button>
      </div>
    </section>

    <!-- Explicit Color Override Matrix -->
    <section class="space-y-4 border-t border-separator pt-6">
      <h2 class="text-sm font-semibold text-muted">
        Explicit <code>color</code> Overrides (<code>variant × color</code>)
      </h2>
      <div v-for="variant in VARIANTS" :key="variant" class="flex flex-wrap items-center gap-3">
        <span class="w-20 text-xs font-medium text-muted">{{ variant }}</span>
        <Button
          v-for="color in COLORS"
          :key="`${variant}-${color}`"
          :variant="variant"
          :color="color"
        >
          {{ color }}
        </Button>
      </div>
    </section>

    <!-- Sizes & Shapes -->
    <section class="space-y-4 border-t border-separator pt-6">
      <h2 class="text-sm font-semibold text-muted">
        Sizes, Logical Slots &amp; Shapes
      </h2>
      <div class="flex flex-wrap items-center gap-3">
        <Button v-for="size in SIZES" :key="size" :size="size">
          Size {{ size.toUpperCase() }}
        </Button>
        <Button variant="secondary">
          <template #start>
            <span>+</span>
          </template>
          Start &amp; End
          <template #end>
            <span>→</span>
          </template>
        </Button>
        <Button icon-only variant="outline" aria-label="Favorite">
          <template #start>
            <span>★</span>
          </template>
        </Button>
      </div>
      <div class="max-w-xs">
        <Button full-width>
          Full Width Action
        </Button>
      </div>
    </section>

    <!-- States: Opt-in wait(), Controlled loading, Disabled & FocusableWhenDisabled -->
    <section class="space-y-4 border-t border-separator pt-6">
      <h2 class="text-sm font-semibold text-muted">
        States &amp; Opt-in Async <code>wait()</code> (Saved: {{ clickCount }})
      </h2>
      <div class="flex flex-wrap items-center gap-3">
        <Button @click="handleOptInAsync">
          Async Save (wait)
        </Button>
        <Button :loading="controlledLoading" color="success" @click="controlledLoading = !controlledLoading">
          Controlled Loading
        </Button>
        <Button variant="outline" @click="controlledLoading = !controlledLoading">
          Toggle Controlled: {{ controlledLoading ? 'ON' : 'OFF' }}
        </Button>
        <Button disabled>
          Disabled
        </Button>
        <Button disabled focusable-when-disabled variant="secondary">
          Focusable Disabled
        </Button>
      </div>
    </section>

    <!-- Polymorphic #render with NuxtLink -->
    <section class="space-y-4 border-t border-separator pt-6">
      <h2 class="text-sm font-semibold text-muted">
        Polymorphic <code>#render</code> (NuxtLink)
      </h2>
      <div class="flex flex-wrap items-center gap-3">
        <Button variant="outline">
          <template #render="{ props, children }">
            <NuxtLink to="/" v-bind="props">
              <component :is="children" />
            </NuxtLink>
          </template>
          Back to Home via NuxtLink
        </Button>
      </div>
    </section>
  </div>
</template>
