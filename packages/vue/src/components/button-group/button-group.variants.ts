import { defineVariants } from '../../utils'

/**
 * Pure BEM variant mapper for ButtonGroup (styles-architecture.md §4.3 & §5.2).
 * Outputs semantic class names only — zero visual utility classes, zero `tailwind-merge`.
 */
export const buttonGroupVariants = defineVariants({
  base: 'button-group',
  variants: {
    orientation: {
      horizontal: 'button-group--horizontal',
      vertical: 'button-group--vertical',
    },
    fullWidth: {
      true: 'button-group--full-width',
    },
    showSeparator: {
      true: '',
      false: 'button-group--no-separator',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
    showSeparator: true,
  },
})
