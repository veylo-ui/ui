import { describe, expect, it } from 'vitest'
import { COLORS, CONFIG_CONTEXT_KEY, defineVariants, SIZES, VARIANTS } from '../index'

describe('@veylo-ui/vue foundation', () => {
  it('exports locked low-hallucination design vocabularies', () => {
    expect(SIZES).toEqual(['sm', 'md', 'lg'])
    expect(VARIANTS).toEqual([
      'primary',
      'secondary',
      'tertiary',
      'soft',
      'outline',
      'ghost',
    ])
    expect(COLORS).toEqual([
      'default',
      'accent',
      'success',
      'warning',
      'danger',
    ])
    expect(typeof CONFIG_CONTEXT_KEY).toBe('symbol')
  })

  it('composes pure BEM classes via tailwind-variants/lite with omitted color staying undefined', () => {
    const buttonVariants = defineVariants({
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
      },
      defaultVariants: {
        size: 'md',
        variant: 'primary',
      },
    })

    // When `color` is omitted, no `--{color}` class is emitted; `.button--{variant}` owns its own default colors.
    expect(buttonVariants()).toBe('button button--md button--primary')
    expect(buttonVariants({ variant: 'outline' })).toBe('button button--md button--outline')
    expect(buttonVariants({ size: 'sm', variant: 'outline', color: 'danger' })).toBe(
      'button button--sm button--outline button--danger',
    )
  })
})
