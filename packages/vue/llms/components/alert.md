# Alert / AlertRoot

> Peer dual-track status banner with CSS Grid layout, automatic semantic icons, `slotClasses` overrides, and a headless `AlertClose` micro-control.

## 1. When to Use
- Inline feedback banners (`primary` surface, `soft` tint, `outline` border) for notices, warnings, errors, and confirmations.
- Use `<Alert>` (convenient peer root) for 80% single-tag cases; switch to `<AlertRoot>` + subparts (compound peer root) for custom DOM order or layout.

## 2. Core Contract
- **Shared Props (`AlertRoot` & `Alert`)**: `variant` (`'primary' | 'soft' | 'outline'`, default `'primary'`; exported as `ALERT_VARIANTS`), `color` (`'default' | 'accent' | 'success' | 'warning' | 'danger'`, omitted by default).
- **Convenient Props (`Alert` only)**: `title`, `description`, `closable` (`boolean`, default `false`), `showIndicator` (`boolean`, default `true`), `closeLabel` (default `'Close'`), `slotClasses` (`Partial<Record<'root' | 'indicator' | 'title' | 'description' | 'action' | 'close', ClassValue>>`).
- **Events**: `Alert` emits `@close(event)`; `AlertClose` emits `@click(event)`.
- **Compound Parts**: `AlertRoot`, `AlertIndicator`, `AlertTitle`, `AlertDescription`, `AlertAction`, `AlertClose` (flat CSS Grid — no `AlertContent` wrapper; subparts strictly require `<AlertRoot>` or `<Alert>`).
- **Convenient Slots (`Alert`)**: `#indicator`, `#title`, `#default` (maps directly to `AlertDescription` and overrides `description` prop), `#action` (renders inside `AlertAction`), `#close`.

## 3. Minimal Examples
```vue
<!-- Convenient track -->
<Alert
  color="warning"
  title="Scheduled maintenance"
  description="Deployments pause at 02:00 UTC."
  closable
  :slot-classes="{ title: 'font-semibold' }"
  @close="dismissed = true"
>
  <template #action>
    <Button size="sm" variant="soft" color="warning">Details</Button>
  </template>
</Alert>

<!-- Compound track (flat CSS Grid, zero wrapper boilerplate) -->
<AlertRoot variant="soft" color="success">
  <AlertIndicator />
  <AlertTitle>Deployment succeeded</AlertTitle>
  <AlertDescription>All 4 edge regions are healthy.</AlertDescription>
  <AlertAction>
    <Button size="sm">View</Button>
  </AlertAction>
  <AlertClose @click="dismissed = true" />
</AlertRoot>
```

## 4. Anti-Patterns (Forbidden)
- Never use `status="danger"` or `color="info"` — use `color="danger"` or `color="accent"` / `color="default"`.
- Never use negative boolean props (`hideIndicator`) or legacy slot names (`#end`, `#description`) — use `:show-indicator="false"`, `#action`, and `#default`.
- Never use React dot syntax (`Alert.Root`, `Alert.Title`) or wrap `<AlertTitle>` in a nonexistent `<AlertContent>`.
- Never render `AlertTitle` / `AlertAction` / `AlertClose` outside `<AlertRoot>` (throws `[Veylo UI]` strict context error).
