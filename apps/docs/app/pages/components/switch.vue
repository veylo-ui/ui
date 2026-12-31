<script setup lang="ts">
import type { SwitchChangeDetails } from '@veylo-ui/vue'
import { COLORS, SIZES } from '@veylo-ui/vue'
import { ref } from 'vue'

defineOptions({
  name: 'SwitchDocsPage',
})

const controlled = ref(true)
const saving = ref(false)
const asyncEnabled = ref(false)
const lastLog = ref('Toggle any Switch to inspect controlled/uncontrolled & form behavior')

function handleControlledChange(value: boolean, details: SwitchChangeDetails) {
  lastLog.value = `Controlled -> ${value ? 'ON' : 'OFF'} (reason: ${details.reason})`
}

function handleAsyncChange(next: boolean, details: SwitchChangeDetails) {
  if (details.reason === 'imperative')
    return
  details.cancel()
  if (saving.value)
    return
  saving.value = true
  lastLog.value = `Saving ${next ? 'ON' : 'OFF'}... (toggle canceled pending server confirmation)`
  setTimeout(() => {
    asyncEnabled.value = next
    saving.value = false
    lastLog.value = `Confirmed -> ${next ? 'ON' : 'OFF'}`
  }, 600)
}

function handleFormSubmit(event: Event) {
  const entries = [
    ...new FormData(event.currentTarget as HTMLFormElement),
  ].map(
    ([key, val]) => `${key}=${String(val)}`,
  )
  lastLog.value = entries.length > 0
    ? `FormData: ${entries.join('&')}`
    : 'FormData: (empty)'
}
</script>

<template>
  <div class="space-y-10">
    <section class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight">
            Switch
          </h1>
          <p class="text-sm text-muted">
            First boolean <code>v-model</code> touchstone — tri-state uncontrolled/controlled guard, HeroUI v3 pill thumb, logical RTL travel, native <code>form.reset()</code>, cancelable <code>@change</code>, and <code>useFieldControl()</code> wiring.
          </p>
        </div>
        <div class="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-muted">
          {{ lastLog }}
        </div>
      </div>
    </section>

    <!-- 1. Sizes (HeroUI v3 exact pill geometry) -->
    <section class="space-y-4 rounded-xl border border-border bg-background p-6">
      <h2 class="text-sm font-semibold">
        Sizes (<code>sm</code> / <code>md</code> / <code>lg</code>)
      </h2>
      <div class="flex flex-wrap items-center gap-6">
        <label
          v-for="s in SIZES"
          :key="s"
          class="inline-flex cursor-pointer items-center gap-3 text-sm font-medium"
        >
          <Switch :size="s" :default-value="s === 'md'" />
          <span>Size {{ s.toUpperCase() }}</span>
        </label>
      </div>
    </section>

    <!-- 2. Semantic Colors (omitted defaults to --accent) -->
    <section class="space-y-4 rounded-xl border border-border bg-background p-6">
      <h2 class="text-sm font-semibold">
        Semantic Colors (omitted <code>color</code> defaults to <code>--accent</code>)
      </h2>
      <div class="flex flex-wrap items-center gap-6">
        <label class="inline-flex cursor-pointer items-center gap-3 text-sm font-medium">
          <Switch default-value />
          <span>Omitted (accent)</span>
        </label>
        <label
          v-for="c in COLORS"
          :key="c"
          class="inline-flex cursor-pointer items-center gap-3 text-sm font-medium"
        >
          <Switch :color="c" default-value />
          <span>{{ c }}</span>
        </label>
      </div>
    </section>

    <!-- 3. Controlled v-model, Cancelable Async Save & Custom #thumb Icons -->
    <section class="grid gap-6 rounded-xl border border-border bg-background p-6 md:grid-cols-2">
      <div class="space-y-4">
        <h2 class="text-sm font-semibold">
          Controlled <code>v-model</code> &amp; Cancelable <code>@change</code>
        </h2>

        <div class="flex items-center justify-between rounded-xl bg-surface p-4 shadow-surface">
          <div>
            <div class="text-sm font-medium">
              Push notifications
            </div>
            <div class="text-xs text-muted">
              State: <code>{{ controlled ? 'ON' : 'OFF' }}</code>
            </div>
          </div>
          <Switch
            v-model="controlled"
            aria-label="Push notifications"
            @change="handleControlledChange"
          />
        </div>

        <div class="flex items-center justify-between rounded-xl bg-surface p-4 shadow-surface">
          <div>
            <div class="text-sm font-medium">
              Automatic cloud backups
            </div>
            <div class="text-xs text-muted">
              {{ saving ? 'Saving to server...' : 'Uses details.cancel() until request settles' }}
            </div>
          </div>
          <Switch
            :model-value="asyncEnabled"
            :aria-busy="saving || undefined"
            aria-label="Automatic cloud backups"
            @change="handleAsyncChange"
          />
        </div>
      </div>

      <div class="space-y-4">
        <h2 class="text-sm font-semibold">
          Custom <code>#thumb</code> Icons &amp; States
        </h2>

        <div class="space-y-3 rounded-xl bg-surface p-4 shadow-surface">
          <label class="flex cursor-pointer items-center justify-between text-sm font-medium">
            <span>Custom thumb indicator (<code>size="lg"</code>)</span>
            <Switch size="lg" color="success" default-value>
              <template #thumb="{ state }">
                <span class="text-[10px] font-bold leading-none">
                  {{ state.checked ? '✓' : '×' }}
                </span>
              </template>
            </Switch>
          </label>

          <label class="flex cursor-not-allowed items-center justify-between text-sm font-medium text-muted">
            <span>Disabled (unchecked &amp; checked)</span>
            <span class="inline-flex items-center gap-3">
              <Switch disabled aria-label="Disabled off" />
              <Switch disabled default-value aria-label="Disabled on" />
            </span>
          </label>

          <label class="flex items-center justify-between text-sm font-medium">
            <span>Read-only (focusable, blocks toggle)</span>
            <Switch readonly default-value aria-label="Read-only setting" />
          </label>
        </div>
      </div>
    </section>

    <!-- 4. Native <form> Submission & form.reset() -->
    <section class="space-y-4 rounded-xl border border-border bg-background p-6">
      <h2 class="text-sm font-semibold">
        Native <code>&lt;form&gt;</code> Submission &amp; <code>form.reset()</code>
      </h2>
      <form class="space-y-4 rounded-xl bg-surface p-5 shadow-surface" @submit.prevent="handleFormSubmit">
        <div class="space-y-3">
          <label class="flex cursor-pointer items-center justify-between text-sm">
            <span>Product updates (<code>default-value="false"</code>)</span>
            <Switch name="updates" />
          </label>
          <label class="flex cursor-pointer items-center justify-between text-sm">
            <span>Security alerts (<code>default-value="true"</code>)</span>
            <Switch name="security" default-value />
          </label>
          <label class="flex cursor-pointer items-center justify-between text-sm">
            <span>Weekly digest (<code>value="weekly"</code>, <code>default-value="true"</code>)</span>
            <Switch name="digest" value="weekly" default-value />
          </label>
        </div>
        <div class="flex items-center gap-3 pt-1">
          <Button type="submit" size="sm">
            Submit Form
          </Button>
          <Button type="reset" size="sm" variant="tertiary">
            Reset to Defaults
          </Button>
        </div>
      </form>
    </section>
  </div>
</template>
