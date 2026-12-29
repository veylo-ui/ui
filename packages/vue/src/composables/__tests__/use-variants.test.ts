import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { defineVariants } from '../../utils'
import { useVariants } from '../use-variants'

describe('useVariants', () => {
  it('normalizes single-slot variant mappers to `{ root }` and reacts to Source changes', () => {
    const size = ref<'sm' | 'md' | 'lg'>('md')
    const sampleVariants = defineVariants({
      base: 'badge',
      variants: {
        size: {
          sm: 'badge--sm',
          md: 'badge--md',
          lg: 'badge--lg',
        },
      },
      defaultVariants: {
        size: 'md',
      },
    })

    const classes = useVariants(sampleVariants, () => ({ size: size.value }))
    expect(classes.value).toEqual({ root: 'badge badge--md' })

    size.value = 'sm'
    expect(classes.value).toEqual({ root: 'badge badge--sm' })
  })

  it('normalizes multi-slot variant mappers (`base` -> `root` and explicit `root`) cleanly', () => {
    const size = ref<'sm' | 'md' | 'lg'>('sm')
    const inputVariants = defineVariants({
      slots: {
        base: 'input',
        control: 'input__control',
      },
      variants: {
        size: {
          sm: {
            base: 'input--sm',
            control: 'input__control--sm',
          },
          md: {
            base: 'input--md',
            control: 'input__control--md',
          },
          lg: {
            base: 'input--lg',
            control: 'input__control--lg',
          },
        },
      },
    })

    const classes = useVariants(inputVariants, () => ({ size: size.value }))
    expect(classes.value).toEqual({
      root: 'input input--sm',
      control: 'input__control input__control--sm',
    })

    size.value = 'lg'
    expect(classes.value).toEqual({
      root: 'input input--lg',
      control: 'input__control input__control--lg',
    })

    // Also verifies recipes declaring an explicit `root` slot drop empty `base`
    const explicitRootVariants = defineVariants({
      slots: {
        root: 'card',
        body: 'card__body',
      },
    })
    const cardClasses = useVariants(explicitRootVariants)
    expect(cardClasses.value).toEqual({
      root: 'card',
      body: 'card__body',
    })
  })
})
