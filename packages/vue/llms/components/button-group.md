# ButtonGroup

> Joined container for related `<Button>` controls with shared context, automatic subtle hairlines, vertical layout, and nested cluster spacing. Single-track component (no `ButtonGroupRoot`).

## 1. When to Use
- Split buttons (`Save | ▾`), segmented actions (`Left | Center | Right`), `Prev | Next` pagers, and clustered action bars via nested `<ButtonGroup>`.
- For roving-tabindex editor toolbars with arrow-key navigation, wait for `<Toolbar>`. For loosely spaced buttons without shared context, use Tailwind `flex gap-2`.

## 2. Core Contract
- **Props**: `size` (`'sm' | 'md' | 'lg'`), `variant` (`'primary' | 'secondary' | 'tertiary' | 'soft' | 'outline' | 'ghost'`), `color` (`'default' | 'accent' | 'success' | 'warning' | 'danger'`, omitted by default), `orientation` (`'horizontal' | 'vertical'`, default `'horizontal'`), `disabled` (logical OR — children cannot bypass), `fullWidth` (`boolean`, default `false`), `showSeparator` (`boolean`, default `true`).
- **Context Precedence**: `size` / `variant` / `color` / `fullWidth` use nearest override (child `<Button>` prop > `<ButtonGroup>` > default); `disabled` uses logical OR. Nested `<ButtonGroup>` inherits `size`/`variant`/`color`/`disabled` from its outer group while keeping `orientation` and `fullWidth` independent.
- **Slots**: `default` (`{ state }`). Pure `<div>` container with Vue default root fallthrough attrs (`role="toolbar"`, `class`, `style`, `aria-label`, etc.); wrap in `<nav>` when landmark semantics are needed.
- **State (`ButtonGroupSlotState`)**: `{ orientation, disabled }`.

## 3. Minimal Examples
```vue
<!-- Joined primary group with automatic hairlines -->
<ButtonGroup variant="primary" size="md">
  <Button>First</Button>
  <Button>Second</Button>
  <Button>Third</Button>
</ButtonGroup>

<!-- Nested clustered toolbar (outer group auto-spaces inner groups via :has()) -->
<ButtonGroup size="sm" variant="outline">
  <ButtonGroup>
    <Button icon-only aria-label="Back">←</Button>
  </ButtonGroup>
  <ButtonGroup>
    <Button>Archive</Button>
    <Button>Report</Button>
  </ButtonGroup>
</ButtonGroup>

<!-- Full-width split button with fixed-width icon trigger -->
<ButtonGroup full-width variant="tertiary">
  <Button>Merge pull request</Button>
  <Button icon-only :full-width="false" aria-label="More merge options">▾</Button>
</ButtonGroup>
```

## 4. Anti-Patterns (Forbidden)
- Never insert a manual `<ButtonGroup.Separator />` inside `<Button>` — hairlines are automatic via CSS `::before` (pass `:show-separator="false"` to disable; never use legacy `separator` or `hideSeparator`).
- Never use `isDisabled`, `orientation="row"`, `as="nav"`, or `#render` (wrap `<nav aria-label="..."><ButtonGroup>...</ButtonGroup></nav>` or pass `role="toolbar"` directly).
- Never try to override a disabled `<ButtonGroup disabled>` with `<Button :disabled="false">` (logical OR keeps children disabled).
