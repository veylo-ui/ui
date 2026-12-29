---
name: veylo-ui
description: Standard operating procedures and anti-pattern guards for building Vue 3.5+ and Nuxt 4+ applications with Veylo UI (@veylo-ui/vue, @veylo-ui/flux, @veylo-ui/styles).
---

# Veylo UI Agent Skill (SOP)

Always follow these 5 mandatory rules when generating or modifying code that consumes Veylo UI:

## 1. Zero React / Cross-Library Syntax
- Always write prefix-free **PascalCase** Vue component tags (`<Button>`, `<Select>`, `<Dialog>`).
- **Never** generate `isDisabled`, `isLoading`, `isOpen`, `Select.Root`, `asChild`, `as`, or upstream engine props like `vaulProps`.
- Use only the canonical vocabulary: `disabled`, `readonly`, `loading`, `required`, `open`, `invalid`; sizes `sm | md | lg`; governed variants `primary | secondary | tertiary | soft | outline | ghost` (components implement subsets starting with mandatory `primary`); colors `default | accent | success | warning | danger` (`default` means explicit neutral `--default`, NOT omitted-prop default — leave `color` omitted so each variant applies its own default color; feedback APIs like `toast.info()` map visually to `--default`).
- Use logical inline slot names `#start` and `#end` (never `#left`/`#right`, `#prefix`/`#suffix`, or `#leading`/`#trailing`).
- For opt-in async button loading without boilerplate refs, use `@click="(_, { wait }) => wait(save())"`.

## 2. Template-First Imperative Services (No JSX / `h()`)
- Never pass JSX or raw `h()` VNodes into Veylo UI APIs.
- For notifications/confirmations/drawers, pick the right progressive layer:
  1. Plain data (`toast.success(...)` / `toast.promise(...)`);
  2. Local template (`const { toast, ToastContent } = useToast()` with `<ToastContent v-slot="...">`);
  3. Global named template registered on root `<Toaster>` for short-lived modals or pure-TS interceptors (using the client-safe imperative handle, SSR no-op).

## 3. Respect Style Layering & Token Customization
- To customize colors, prefer overriding public component CSS variables (hover/active states update automatically).
- If overriding background with a Tailwind utility class, pair it with explicit `hover:` utilities; never use `!important` or target internal private classes.

## 4. Check Component Micro-Cards Before Writing
- Whenever uncertain about exact props, slots, or events, read `node_modules/@veylo-ui/vue/llms/llms.txt` and the component's ~1KB micro-card first instead of guessing.

## 5. Dual-Track & `#render` Selection
- Default to the main ergonomic component (`Modal`, `Select`, `Dialog`) for standard flows.
- Switch to `*Root` (`ModalRoot`, `SelectRoot`, `DialogRoot`) + parts when customizing internal structure.
- Always use `#render="{ props }"` (`v-bind="props"`) for custom elements or `NuxtLink`, and `composeProps` when merging multiple headless triggers.
