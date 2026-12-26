<script setup lang="ts">
const route = useRoute()

const { data: page } = await useAsyncData(`content:${route.path}`, () =>
  queryCollection('content').path(route.path).first())
</script>

<template>
  <article class="space-y-6 rounded-xl border border-border bg-surface p-8 shadow-surface">
    <ContentRenderer v-if="page" :value="page" class="space-y-4" />
    <p v-else class="text-sm text-muted">
      Document not found for <code>{{ route.path }}</code>.
    </p>

    <section class="grid grid-cols-2 gap-3 border-t border-separator pt-6 sm:grid-cols-4">
      <div class="rounded-md bg-accent-soft px-3 py-2 text-xs font-medium text-accent-soft-foreground">
        Accent Soft
      </div>
      <div class="rounded-md bg-success-soft px-3 py-2 text-xs font-medium text-success-soft-foreground">
        Success Soft
      </div>
      <div class="rounded-md bg-warning-soft px-3 py-2 text-xs font-medium text-warning-soft-foreground">
        Warning Soft
      </div>
      <div class="rounded-md bg-danger-soft px-3 py-2 text-xs font-medium text-danger-soft-foreground">
        Danger Soft
      </div>
    </section>
  </article>
</template>
