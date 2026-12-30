import type {
  ClassValue,
  TVLiteConfig,
  TVReturnType,
} from 'tailwind-variants/lite'
import type { Color, Orientation, Size, Variant } from '../types'
import { tv } from 'tailwind-variants/lite'

type ClassNameValue = string | readonly ClassNameValue[] | null | undefined | false

type SlotsMap = Record<string, ClassNameValue> | undefined

type SlotClassEntry<S extends SlotsMap> = S extends undefined
  ? ClassNameValue
  : ClassNameValue | ({ base?: ClassNameValue } & { [K in keyof S]?: ClassNameValue })

type LiteralKeys<T> = {
  [K in keyof T]: string extends K ? never : number extends K ? never : symbol extends K ? never : K
}[keyof T]

type RejectExtraKeys<Actual, Allowed extends PropertyKey> = {
  [K in Exclude<LiteralKeys<Actual>, Allowed>]: never
}

type GovernedSizeAxis<S, Val>
  = Record<Size, Val> & RejectExtraKeys<S, Size>

type GovernedVariantAxis<Var, Val>
  = { primary: Val }
    & Partial<Record<Variant, Val>>
    & RejectExtraKeys<Var, Variant>

type GovernedColorAxis<C, Val>
  = Record<Color, Val> & RejectExtraKeys<C, Color>

type GovernedOrientationAxis<O, Val>
  = Record<Orientation, Val> & RejectExtraKeys<O, Orientation>

type GovernedVariants<V, S extends SlotsMap>
  = (V extends { size: infer SizeMap }
    ? { size: GovernedSizeAxis<SizeMap, SlotClassEntry<S>> }
    : unknown)
  & (V extends { variant: infer VariantMap }
    ? { variant: GovernedVariantAxis<VariantMap, SlotClassEntry<S>> }
    : unknown)
  & (V extends { color: infer ColorMap }
    ? { color: GovernedColorAxis<ColorMap, SlotClassEntry<S>> }
    : unknown)
  & (V extends { orientation: infer OrientationMap }
    ? { orientation: GovernedOrientationAxis<OrientationMap, SlotClassEntry<S>> }
    : unknown)

type GovernedDefaultVariants<V extends Record<string, Record<string, unknown>>> = {
  [K in keyof V]?: K extends 'color'
    ? never
    : keyof V[K] extends 'true' | 'false' | true | false
      ? boolean
      : keyof V[K]
}

type VariantsInputConstraint = Record<string, Record<string, any>>

export interface DefineVariantsOptions<
  V extends VariantsInputConstraint,
  B extends ClassNameValue,
  S extends SlotsMap,
> {
  base?: B
  slots?: S
  variants?: V & GovernedVariants<V, S>
  defaultVariants?: GovernedDefaultVariants<NoInfer<V>>
  compoundVariants?: ReadonlyArray<Record<string, unknown> & { class?: SlotClassEntry<S> | ClassValue }>
  compoundSlots?: ReadonlyArray<{
    slots: ReadonlyArray<S extends undefined ? 'base' : keyof S | 'base'>
    class?: ClassNameValue | ClassValue
  } & Record<string, unknown>>
}

export interface DefineVariants {
  <
    V extends VariantsInputConstraint = Record<string, never>,
    B extends ClassNameValue = undefined,
    S extends SlotsMap = undefined,
  >(
    options: DefineVariantsOptions<V, B, S>,
    config?: TVLiteConfig,
  ): TVReturnType<V, S, B, undefined, undefined, undefined>
}

/**
 * Zero-runtime compile-time governed wrapper over `tailwind-variants/lite`'s `tv`.
 *
 * Enforces Veylo UI's design-system vocabulary directly in TypeScript:
 * 1. `size` (when present) must implement all `Size` keys (`sm | md | lg`) with no extras.
 * 2. `variant` (when present) must include mandatory `primary` and only governed `Variant` keys.
 * 3. `color` (when present) must implement all `Color` keys (`default | accent | success | warning | danger`) with no extras.
 * 4. `defaultVariants.color` is forbidden so `.{component}--{variant}` owns its natural default colors.
 */
export const defineVariants: DefineVariants = tv as unknown as DefineVariants
