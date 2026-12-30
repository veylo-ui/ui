<script setup lang="ts">
import type { ButtonVariant, Color, Size } from '@veylo-ui/vue'
import { COLORS, SIZES } from '@veylo-ui/vue'
import { ref } from 'vue'

defineOptions({
  name: 'ButtonGroupDocsPage',
})

const variants: readonly ButtonVariant[] = [
  'primary',
  'secondary',
  'tertiary',
  'soft',
  'outline',
  'ghost',
]

const selectedColor = ref<Color | undefined>(undefined)
const showSeparator = ref(true)
const groupDisabled = ref(false)
const activeAlign = ref<'start' | 'center' | 'end'>('start')
const lastAction = ref('Click any grouped button')

function record(label: string) {
  lastAction.value = `Triggered: ${label}`
}
</script>

<template>
  <div class="space-y-10">
    <section class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight">
            ButtonGroup
          </h1>
          <p class="text-sm text-muted">
            Joined button container with shared Context, automatic CSS <code>::before</code> hairlines, vertical layout, and nested cluster spacing.
          </p>
        </div>
        <div class="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-muted">
          {{ lastAction }}
        </div>
      </div>
    </section>

    <!-- 1. Variants & Color Override -->
    <section class="space-y-4 rounded-xl border border-border bg-surface p-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-sm font-semibold">
          Variants &amp; Context Color Override
        </h2>
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            class="rounded-md border border-border px-2.5 py-1"
            :class="selectedColor === undefined ? 'bg-accent text-accent-foreground border-transparent' : 'bg-surface-secondary'"
            @click="selectedColor = undefined"
          >
            Default (omitted)
          </button>
          <button
            v-for="c in COLORS"
            :key="c"
            type="button"
            class="rounded-md border border-border px-2.5 py-1"
            :class="selectedColor === c ? 'bg-accent text-accent-foreground border-transparent' : 'bg-surface-secondary'"
            @click="selectedColor = c"
          >
            {{ c }}
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <div
          v-for="v in variants"
          :key="v"
          class="flex flex-col gap-1.5"
        >
          <span class="text-xs text-muted">{{ v }}</span>
          <ButtonGroup
            :variant="v"
            :color="selectedColor"
            :separator="showSeparator"
            :disabled="groupDisabled || undefined"
          >
            <Button @click="record(`${v} / First`)">
              First
            </Button>
            <Button @click="record(`${v} / Second`)">
              Second
            </Button>
            <Button @click="record(`${v} / Third`)">
              Third
            </Button>
          </ButtonGroup>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-4 pt-2 text-xs">
        <label class="inline-flex items-center gap-2">
          <input v-model="showSeparator" type="checkbox">
          <span>Show automatic separator</span>
        </label>
        <label class="inline-flex items-center gap-2">
          <input v-model="groupDisabled" type="checkbox">
          <span>Group disabled (logical OR)</span>
        </label>
      </div>
    </section>

    <!-- 2. Sizes -->
    <section class="space-y-4 rounded-xl border border-border bg-surface p-6">
      <h2 class="text-sm font-semibold">
        Sizes (Propagated via Context)
      </h2>
      <div class="flex flex-wrap items-end gap-4">
        <div
          v-for="s in (SIZES as readonly Size[])"
          :key="s"
          class="flex flex-col gap-1.5"
        >
          <span class="text-xs text-muted">{{ s }}</span>
          <ButtonGroup :size="s" variant="tertiary">
            <Button @click="record(`${s} / Prev`)">
              Previous
            </Button>
            <Button @click="record(`${s} / Next`)">
              Next
            </Button>
          </ButtonGroup>
        </div>
      </div>
    </section>

    <!-- 3. Nested Clustered ButtonGroup (shadcn/ui style) -->
    <section class="space-y-4 rounded-xl border border-border bg-surface p-6">
      <div class="space-y-1">
        <h2 class="text-sm font-semibold">
          Nested ButtonGroups (Auto Cluster Spacing + Cascading Context)
        </h2>
        <p class="text-xs text-muted">
          Outer group sets <code>size="sm" variant="outline"</code> once; inner groups inherit automatically while remaining visually separated via CSS <code>:has(&gt; .button-group)</code>.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-6">
        <ButtonGroup size="sm" variant="outline" aria-label="Mailbox toolbar">
          <ButtonGroup>
            <Button icon-only aria-label="Back" @click="record('Back')">
              ←
            </Button>
          </ButtonGroup>

          <ButtonGroup>
            <Button @click="record('Archive')">
              Archive
            </Button>
            <Button @click="record('Report')">
              Report
            </Button>
          </ButtonGroup>

          <ButtonGroup>
            <Button @click="record('Snooze')">
              Snooze
            </Button>
            <Button icon-only aria-label="More options" @click="record('More')">
              ▾
            </Button>
          </ButtonGroup>

          <ButtonGroup variant="soft" color="danger">
            <Button @click="record('Delete')">
              Delete
            </Button>
          </ButtonGroup>
        </ButtonGroup>
      </div>
    </section>

    <!-- 4. Vertical & Full-Width Split Button -->
    <section class="grid gap-6 rounded-xl border border-border bg-surface p-6 md:grid-cols-2">
      <div class="space-y-3">
        <h2 class="text-sm font-semibold">
          Vertical Orientation
        </h2>
        <div class="flex items-start gap-6">
          <ButtonGroup orientation="vertical" variant="outline">
            <Button @click="record('Top')">
              Top Action
            </Button>
            <Button @click="record('Middle')">
              Middle Action
            </Button>
            <Button @click="record('Bottom')">
              Bottom Action
            </Button>
          </ButtonGroup>

          <ButtonGroup orientation="vertical" variant="tertiary" size="sm">
            <Button icon-only aria-label="Zoom in" @click="record('Zoom in')">
              +
            </Button>
            <Button icon-only aria-label="Reset zoom" @click="record('Reset zoom')">
              1:1
            </Button>
            <Button icon-only aria-label="Zoom out" @click="record('Zoom out')">
              −
            </Button>
          </ButtonGroup>
        </div>
      </div>

      <div class="space-y-3">
        <h2 class="text-sm font-semibold">
          Full Width &amp; Split Button Override
        </h2>
        <div class="space-y-3">
          <ButtonGroup full-width variant="tertiary">
            <Button
              :variant="activeAlign === 'start' ? 'primary' : undefined"
              @click="activeAlign = 'start'"
            >
              Start
            </Button>
            <Button
              :variant="activeAlign === 'center' ? 'primary' : undefined"
              @click="activeAlign = 'center'"
            >
              Center
            </Button>
            <Button
              :variant="activeAlign === 'end' ? 'primary' : undefined"
              @click="activeAlign = 'end'"
            >
              End
            </Button>
          </ButtonGroup>

          <ButtonGroup full-width variant="primary">
            <Button @click="record('Merge pull request')">
              Merge pull request
            </Button>
            <Button
              icon-only
              :full-width="false"
              aria-label="Choose merge method"
              @click="record('Choose merge method')"
            >
              ▾
            </Button>
          </ButtonGroup>
        </div>
      </div>
    </section>

    <!-- 5. Semantic Wrapper & Fallthrough Attrs -->
    <section class="space-y-3 rounded-xl border border-border bg-surface p-6">
      <h2 class="text-sm font-semibold">
        Semantic <code>&lt;nav&gt;</code> Wrapper &amp; Native <code>role="toolbar"</code> Fallthrough
      </h2>
      <div class="flex flex-wrap items-center gap-6">
        <nav aria-label="Page navigation">
          <ButtonGroup variant="outline" size="sm">
            <Button @click="record('Page 1')">
              1
            </Button>
            <Button variant="primary" @click="record('Page 2')">
              2
            </Button>
            <Button @click="record('Page 3')">
              3
            </Button>
          </ButtonGroup>
        </nav>

        <ButtonGroup role="toolbar" aria-label="Text formatting" variant="tertiary" size="sm">
          <Button @click="record('Bold')">
            B
          </Button>
          <Button @click="record('Italic')">
            I
          </Button>
          <Button @click="record('Underline')">
            U
          </Button>
        </ButtonGroup>
      </div>
    </section>
  </div>
</template>
