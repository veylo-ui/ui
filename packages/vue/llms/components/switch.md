# Switch

> Atomic boolean toggle control built on `@ui-sdk/core/switch` with tri-state `v-model`, hidden native `<input type="checkbox">` form submission & `form.reset()`, HeroUI v3 pill thumb geometry, logical RTL motion, and automatic `useFieldControl()` wiring. Single-track component (no `SwitchRoot`).

## 1. When to Use
- Immediate on/off settings (e.g. Airplane mode, notifications, feature flags) that take effect right away.
- Compose labels outside with native `<label>` or `<Field>` (`FieldLabel` + `FieldDescription` + `FieldError`).

## 2. Core Contract
- **Props**: `size` (`'sm' | 'md' | 'lg'`, default `'md'`), `color` (`'default' | 'accent' | 'success' | 'warning' | 'danger'`, omitted by default so checked track uses `--accent`), `modelValue` (`boolean`, controlled via `v-model`; leave omitted for uncontrolled mode), `defaultValue` (`boolean`, uncontrolled initial & `form.reset()` target), `disabled`, `readonly`, `required`, `name`, `value` (default `'on'`), `form`.
- **Events**: `@update:modelValue(value: boolean)`, `@change(value: boolean, details: { reason: 'press' | 'reset' | 'restore' | 'imperative', cancel: () => void })`.
- **Slots**: `#thumb="{ state }"` (custom icon inside the sliding pill thumb), `#render="{ props, state, children }"`.
- **State (`SwitchSlotState`)**: `{ checked, disabled, readonly, required }`.
- **Expose**: `{ focus, blur }`.

## 3. Minimal Examples
```vue
<!-- Controlled v-model with native label -->
<label class="inline-flex items-center gap-3 text-sm font-medium">
  <Switch v-model="enabled" />
  Enable notifications
</label>

<!-- Uncontrolled form field with custom thumb icon & semantic color -->
<Switch name="digest" value="weekly" default-value size="lg" color="success" aria-label="Weekly digest">
  <template #thumb="{ state }">
    <CheckIcon v-if="state.checked" />
  </template>
</Switch>
```

## 4. Anti-Patterns (Forbidden)
- Never use `v-model:checked`, `defaultChecked`, `isSelected`, `isDisabled`, or `readOnly` — use `v-model`, `defaultValue`, `disabled`, and `readonly`.
- Never pass label text as a default slot inside `<Switch>` (wrap with `<label>` or `<Field>` instead).
- Never use `as` or `asChild`; use `#render="{ props, children }"`.
