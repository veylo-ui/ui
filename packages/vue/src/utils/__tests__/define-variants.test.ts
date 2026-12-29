import { describe, expect, it } from 'vitest'
import { defineVariants } from '../define-variants'

describe('defineVariants', () => {
  it('produces pure BEM classes for governed single-slot and multi-slot recipes', () => {
    const badgeVariants = defineVariants({
      base: 'badge',
      variants: {
        size: {
          sm: 'badge--sm',
          md: 'badge--md',
          lg: 'badge--lg',
        },
        variant: {
          primary: 'badge--primary',
          soft: 'badge--soft',
        },
        color: {
          default: 'badge--default',
          accent: 'badge--accent',
          success: 'badge--success',
          warning: 'badge--warning',
          danger: 'badge--danger',
        },
      },
      defaultVariants: {
        size: 'md',
        variant: 'primary',
      },
    })

    expect(badgeVariants()).toBe('badge badge--md badge--primary')
    expect(badgeVariants({ variant: 'soft', color: 'success' })).toBe(
      'badge badge--md badge--soft badge--success',
    )
  })

  it('enforces governed vocabulary rules at compile time', () => {
    // Valid minimal recipe without governed axes
    const dividerVariants = defineVariants({
      base: 'divider',
      variants: {
        orientation: {
          horizontal: 'divider--horizontal',
          vertical: 'divider--vertical',
        },
      },
    })
    expect(dividerVariants({ orientation: 'vertical' })).toBe('divider divider--vertical')

    // Compile-time guard checks (type-only; never executed at runtime)
    const _typeGuards = () => {
      defineVariants({
        variants: {
          // @ts-expect-error `size` must include all Size keys (`sm | md | lg`)
          size: {
            sm: 'x--sm',
            md: 'x--md',
          },
        },
      })

      defineVariants({
        variants: {
          size: {
            sm: 'x--sm',
            md: 'x--md',
            lg: 'x--lg',
            // @ts-expect-error `xl` is outside governed Size vocabulary
            xl: 'x--xl',
          },
        },
      })

      defineVariants({
        variants: {
          // @ts-expect-error `variant` must include mandatory `primary`
          variant: {
            secondary: 'x--secondary',
          },
        },
      })

      defineVariants({
        variants: {
          variant: {
            primary: 'x--primary',
            // @ts-expect-error `solid` is outside governed Variant vocabulary
            solid: 'x--solid',
          },
        },
      })

      defineVariants({
        variants: {
          color: {
            default: 'x--default',
            accent: 'x--accent',
            success: 'x--success',
            warning: 'x--warning',
            danger: 'x--danger',
            // @ts-expect-error `info` is forbidden in governed Color vocabulary
            info: 'x--info',
          },
        },
      })

      defineVariants({
        variants: {
          color: {
            default: 'x--default',
            accent: 'x--accent',
            success: 'x--success',
            warning: 'x--warning',
            danger: 'x--danger',
          },
        },
        defaultVariants: {
          // @ts-expect-error `defaultVariants.color` is forbidden (variants own default colors)
          color: 'accent',
        },
      })
    }

    expect(typeof _typeGuards).toBe('function')
  })
})
