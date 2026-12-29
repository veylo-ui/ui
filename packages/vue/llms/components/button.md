# Button

> Atomic action trigger built on `@ui-sdk/core/button`. Single-track component (no `ButtonRoot`).

## 1. When to Use
- Primary/secondary/tertiary actions, form submits, opt-in async operations (`:loading` or `wait(...)`), and styled links via `#render`.
- For host-owned micro-controls (Dialog close `×`, Input clear), do **not** use `<Button>` — use host slot primitives.

## 2. Core Contract
- **Props**: `size` (`'sm' | 'md' | 'lg'`, default `'md'`), `variant` (`'primary' | 'secondary' | 'tertiary' | 'soft' | 'outline' | 'ghost'`, default `'primary'`), `color` (`'default' | 'accent' | 'success' | 'warning' | 'danger'`, omitted by default so each variant uses its own natural colors; `'default'` means explicit neutral gray), `type` (`'button' | 'submit' | 'reset'`), `disabled`, `focusableWhenDisabled`, `loading`, `fullWidth`, `iconOnly`, `pendingAnnouncement`.
- **Events**: `@click="(event, { wait }) => ..."` — wrap a Promise in `wait(...)` to opt into automatic loading/pending state until settled.
- **Slots**: `default`, `#start`, `#end` (logical inline-start/end, RTL-ready), `#spinner`, `#render="{ props, state, children }"`.
- **Expose**: `{ focus, blur }` (use Vue's native `$el` for root DOM access).

## 3. Minimal Examples
```vue
<!-- Self-contained variants (omit `color` for natural variant defaults) -->
<Button @click="(_, { wait }) => wait(save())">Save</Button>
<Button variant="secondary">Edit</Button>
<Button variant="tertiary">Cancel</Button>
<Button variant="soft" color="danger">Remove</Button>
<Button icon-only variant="outline" aria-label="Search"><template #start><SearchIcon /></template></Button>

<!-- Polymorphic NuxtLink via #render -->
<Button variant="outline">
  <template #render="{ props, children }">
    <NuxtLink to="/docs" v-bind="props"><component :is="children" /></NuxtLink>
  </template>
  Read Docs
</Button>
```

## 4. Anti-Patterns (Forbidden)
- Never write lowercase `<button>` for the component; never use `variant="solid"`, `isDisabled`, `isLoading`, `size="xs"`, or `type="primary"`.
- Never pass `color="default"` just to get a variant's default look (omit `color` instead; `'default'` explicitly forces neutral gray).
- Never use `as="a"` or `asChild`; always use `#render="{ props }"`.
- Never use `#left`/`#right`/`#prefix`/`#suffix`; always use `#start`/`#end`.
- Never omit `aria-label` on `iconOnly` buttons; never use `!important` to override colors (override `--button-bg` instead).
