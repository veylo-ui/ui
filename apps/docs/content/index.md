---
title: Veylo UI — Phase 0 SSR & Token Skeleton
description: Minimal Nuxt 4 + Nuxt Content + Tailwind CSS v4 verification harness for Veylo UI.
---

# Veylo UI

Phase 0 monorepo skeleton & real Nuxt 4 SSR hydration verification harness.

- **Styles**: `@veylo-ui/styles` (OKLCH base tokens + `color-mix` computed tokens + Tailwind v4 `@theme inline` + Lightning CSS)
- **Primitives**: `@veylo-ui/primitives` (pure TypeScript on `@ui-sdk/core`)
- **Core Vue**: `@veylo-ui/vue` (Vue 3.5+ on `@ui-sdk/vue`, prefix-free PascalCase, `#render`, `tailwind-variants/lite`)
- **Streaming AI**: `@veylo-ui/flux` (protocol-neutral AI components)
- **Nuxt Integration**: `@veylo-ui/nuxt` (official Nuxt 4 module)
