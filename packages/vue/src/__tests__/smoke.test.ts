import { describe, expect, it } from 'vitest'
import { COLORS, CONFIG_CONTEXT_KEY, SIZES, tv, VARIANTS } from '../index'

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

  it('composes pure BEM classes via tailwind-variants/lite without tailwind-merge', () => {
    const buttonVariants = tv({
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
      },
      defaultVariants: {
        size: 'md',
        variant: 'primary',
      },
    })

    expect(buttonVariants()).toBe('button button--md button--primary')
    expect(buttonVariants({ size: 'sm', variant: 'ghost' })).toBe('button button--sm button--ghost')
  })
})
