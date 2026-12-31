import { defineVariants } from '../../utils/define-variants'

/**
 * Pure multi-slot BEM class recipe for Alert / AlertRoot (styles-architecture.md §4.3).
 *
 * - `slots.root` aligns with `useVariants`'s normalized `root` key and `slotClasses.root`.
 * - `defaultVariants.color` is intentionally omitted (enforced by `defineVariants`).
 */
export const alertVariants = defineVariants({
  slots: {
    root: 'alert',
    indicator: 'alert__indicator',
    title: 'alert__title',
    description: 'alert__description',
    action: 'alert__action',
    close: 'alert__close',
  },
  variants: {
    variant: {
      primary: { root: 'alert--primary' },
      soft: { root: 'alert--soft' },
      outline: { root: 'alert--outline' },
    },
    color: {
      default: { root: 'alert--default' },
      accent: { root: 'alert--accent' },
      success: { root: 'alert--success' },
      warning: { root: 'alert--warning' },
      danger: { root: 'alert--danger' },
    },
  },
  defaultVariants: {
    variant: 'primary',
  },
})
