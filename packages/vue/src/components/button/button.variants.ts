import { defineVariants } from '../../utils'

/**
 * Pure BEM variant mapper for Button (styles-architecture.md §4.3 & §5.2).
 * Outputs semantic class names only — zero visual utility classes, zero `tailwind-merge`.
 * Governed at compile time by `defineVariants` (`Size`, `Variant` with mandatory `primary`, `Color`, no `defaultVariants.color`).
 */
export const buttonVariants = defineVariants({
  base: 'button',
  variants: {
    size: {
      sm: 'button--sm',
      md: 'button--md',
      lg: 'button--lg',
    },
    variant: {
      primary: 'button--primary',
      secondary: 'button--secondary',
      tertiary: 'button--tertiary',
      soft: 'button--soft',
      outline: 'button--outline',
      ghost: 'button--ghost',
    },
    color: {
      default: 'button--default',
      accent: 'button--accent',
      success: 'button--success',
      warning: 'button--warning',
      danger: 'button--danger',
    },
    fullWidth: {
      true: 'button--full-width',
    },
    iconOnly: {
      true: 'button--icon-only',
    },
  },
  defaultVariants: {
    size: 'md',
    variant: 'primary',
  },
})
