import { defineVariants } from '../../utils/define-variants'

/**
 * Pure BEM variant mapper for Switch (styles-architecture.md §4.3 & §5.2).
 *
 * - Outputs semantic BEM class names only — zero visual utility classes, zero `tailwind-merge`.
 * - `defaultVariants.color` is intentionally omitted (enforced by `defineVariants`).
 */
export const switchVariants = defineVariants({
  base: 'switch',
  variants: {
    size: {
      sm: 'switch--sm',
      md: 'switch--md',
      lg: 'switch--lg',
    },
    color: {
      default: 'switch--default',
      accent: 'switch--accent',
      success: 'switch--success',
      warning: 'switch--warning',
      danger: 'switch--danger',
    },
  },
  defaultVariants: {
    size: 'md',
  },
})
