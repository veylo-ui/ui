<script setup lang="ts">
import type { AlertVariant, Color } from '@veylo-ui/vue'
import { ALERT_VARIANTS, COLORS } from '@veylo-ui/vue'
import { ref } from 'vue'

defineOptions({
  name: 'AlertDocsPage',
})

const selectedVariant = ref<AlertVariant>('primary')
const showClosable = ref(true)
const showCompound = ref(true)
const lastEvent = ref('Interact with any Alert action or close button')

const colorCopy: Record<Color, { title: string, description: string }> = {
  default: {
    title: 'New version available',
    description: 'Veylo UI v0.1 includes peer dual-track Alert and AlertRoot components.',
  },
  accent: {
    title: 'Sync in progress',
    description: 'Workspace design tokens are syncing across 4 active packages.',
  },
  success: {
    title: 'Deployment succeeded',
    description: 'All edge regions passed health checks with zero hydration warnings.',
  },
  warning: {
    title: 'Scheduled maintenance',
    description: 'Background workers will pause briefly at 02:00 UTC.',
  },
  danger: {
    title: 'Unable to publish package',
    description: 'Authentication token expired. Re-authenticate and try again.',
  },
}

function record(message: string) {
  lastEvent.value = message
}
</script>

<template>
  <div class="space-y-10">
    <section class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight">
            Alert / AlertRoot
          </h1>
          <p class="text-sm text-muted">
            Peer dual-track status banner: CSS Grid layout (zero <code>AlertContent</code> wrapper), flat <code>&lt;Alert&gt;</code> &amp; <code>&lt;AlertRoot&gt;</code> roots, multi-slot <code>slotClasses</code>, strict <code>createContext</code>, and headless <code>AlertClose</code>.
          </p>
        </div>
        <div class="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-muted">
          {{ lastEvent }}
        </div>
      </div>
    </section>

    <!-- 1. Variants & Semantic Colors -->
    <section class="space-y-4 rounded-xl border border-border bg-background p-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-sm font-semibold">
          Convenient Track (<code>&lt;Alert&gt;</code>) · Variants &amp; Semantic Colors
        </h2>
        <div class="flex items-center gap-2 text-xs">
          <button
            v-for="v in ALERT_VARIANTS"
            :key="v"
            type="button"
            class="rounded-md border border-border px-2.5 py-1"
            :class="selectedVariant === v ? 'bg-accent text-accent-foreground border-transparent' : 'bg-surface-secondary'"
            @click="selectedVariant = v"
          >
            {{ v }}
          </button>
        </div>
      </div>

      <div class="space-y-3">
        <Alert
          :variant="selectedVariant"
          title="Default (color omitted)"
          description="Leaving color omitted lets .alert--{variant} own its natural foreground and icon."
        />

        <Alert
          v-for="c in COLORS"
          :key="c"
          :variant="selectedVariant"
          :color="c"
          :title="colorCopy[c].title"
          :description="colorCopy[c].description"
        />
      </div>
    </section>

    <!-- 2. Dual-Track Side-by-Side Comparison -->
    <section class="grid gap-6 rounded-xl border border-border bg-background p-6 md:grid-cols-2">
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold">
            Convenient Track (<code>&lt;Alert&gt;</code> + <code>slotClasses</code>)
          </h2>
          <Button
            v-if="!showClosable"
            size="sm"
            variant="tertiary"
            @click="showClosable = true"
          >
            Reset
          </Button>
        </div>

        <Alert
          v-if="showClosable"
          variant="soft"
          color="warning"
          title="API rate limit at 85%"
          description="Upgrade your plan or enable request batching to avoid throttling."
          closable
          :slot-classes="{ title: 'tracking-wide' }"
          @close="showClosable = false; record('Convenient Alert closed')"
        >
          <template #action>
            <Button
              size="sm"
              variant="soft"
              color="warning"
              @click="record('Clicked Upgrade inside #action')"
            >
              Upgrade
            </Button>
          </template>
        </Alert>
      </div>

      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold">
            Compound Track (<code>&lt;AlertRoot&gt;</code> + Flat Parts)
          </h2>
          <Button
            v-if="!showCompound"
            size="sm"
            variant="tertiary"
            @click="showCompound = true"
          >
            Reset
          </Button>
        </div>

        <AlertRoot
          v-if="showCompound"
          variant="outline"
          color="accent"
        >
          <AlertIndicator />
          <AlertTitle class="font-semibold">
            Flat compound composition
          </AlertTitle>
          <AlertDescription>
            CSS Grid places indicator, title, description, action, and close cleanly without an extra wrapper component.
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              variant="primary"
              @click="record('Compound AlertAction clicked')"
            >
              Review
            </Button>
          </AlertAction>
          <AlertClose
            aria-label="Close compound alert"
            @click="showCompound = false; record('Compound AlertClose clicked')"
          />
        </AlertRoot>
      </div>
    </section>

    <!-- 3. Custom Slots & Minimal Default Body -->
    <section class="space-y-3 rounded-xl border border-border bg-background p-6">
      <h2 class="text-sm font-semibold">
        Named Slot Overrides &amp; Minimal Default Body
      </h2>
      <Alert color="success">
        Saved changes to <strong>alert.css</strong> with zero lint errors.
      </Alert>
      <Alert
        color="accent"
        title="Fallback prop title (overridden by #title)"
        :show-indicator="false"
      >
        <template #title>
          Custom <code>#title</code> slot takes precedence over the <code>title</code> prop
        </template>
        Indicator hidden via <code>:show-indicator="false"</code>; body rendered via default slot.
      </Alert>
    </section>
  </div>
</template>
