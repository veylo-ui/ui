import type { FunctionalComponent, PropType, VNode } from 'vue'
import type { RenderSlotScope } from '../../types'
import { defineComponent, h } from 'vue'

export interface PolymorphicProps<State = unknown> {
  /** Default native HTML tag rendered when no `#render` slot is supplied. */
  tag: string
  /** Behavioral element bindings produced by `useSlot` / composable `bindings`. */
  bindings: Record<string, unknown>
  /** Reactive component state forwarded into `#render` scope. */
  state: State
  /** Optional `#render` slot function from the host component (`slots.render`). */
  render?: (scope: RenderSlotScope<State>) => VNode[]
}

/**
 * Lazy stateful host mounted ONLY when `#render` is provided (~5% polymorphic path).
 *
 * Keeps the `children` `FunctionalComponent` identity stable across renders so
 * `<component :is="children" />` patches in place instead of unmounting/remounting DOM
 * whenever reactive state or parent props update.
 */
const PolymorphicRenderHost = defineComponent({
  name: 'PolymorphicRenderHost',
  inheritAttrs: false,
  props: {
    bindings: {
      type: Object as PropType<Record<string, unknown>>,
      required: true,
    },
    state: {
      type: null as unknown as PropType<unknown>,
      required: true,
    },
    render: {
      type: Function as PropType<(scope: RenderSlotScope<any>) => VNode[]>,
      required: true,
    },
  },
  setup(props, { slots }) {
    const children: FunctionalComponent = () => slots.default?.() ?? null

    return () => props.render({
      props: props.bindings,
      state: props.state,
      children,
    })
  },
})

function withHostClass(
  baseBindings: Record<string, unknown>,
  hostClass: unknown,
): Record<string, unknown> {
  if (!hostClass)
    return baseBindings

  // `baseBindings` is a plain object from `handle.slot` (never a Vue Proxy).
  // Passing `[hostClass, baseBindings.class]` delegates class normalization natively to Vue.
  return {
    ...baseBindings,
    class: baseBindings.class
      ? [hostClass, baseBindings.class]
      : hostClass,
  }
}

/**
 * Internal zero-duplication polymorphic root helper (component-architecture.md §4.1).
 *
 * - Accepts view-layer `:class` via fallthrough `attrs.class` and combines it with `bindings.class`
 *   using Vue's native array syntax `[hostClass, userClass]`, keeping headless composables 100% class-free.
 * - Default fast path (no `#render` slot): pure `FunctionalComponent` with zero extra
 *   component instance, zero Vue DevTools wrapper node, and single-root element output.
 * - `#render` path: delegates to `PolymorphicRenderHost` to guarantee stable `children` identity.
 *
 * @internal
 */
export const Polymorphic: FunctionalComponent<PolymorphicProps<any>> = (props, { attrs, slots }) => {
  const mergedBindings = withHostClass(props.bindings, attrs.class)

  if (props.render) {
    return h(
      PolymorphicRenderHost,
      {
        bindings: mergedBindings,
        state: props.state,
        render: props.render,
      },
      slots,
    )
  }

  return h(props.tag, mergedBindings, slots.default?.())
}

Polymorphic.inheritAttrs = false
Polymorphic.props = ['tag', 'bindings', 'state', 'render']
