import type { ComputedRef } from 'vue'
import type { SlotExtendAttrs } from '../../composables/use-slot'
import type { Source } from '../../types'
import type { ButtonClickContext, ButtonType } from './button.types'
import { button as buttonPrimitive } from '@ui-sdk/core/button'
import { usePrimitive } from '@ui-sdk/vue/primitive'
import { ariaAttr, dataAttr, noop } from '@veylo-ui/internal-shared'
import { computed, ref, toValue } from 'vue'
import { useElementRef } from '../../composables/use-element-ref'
import { useSlot } from '../../composables/use-slot'

export interface UseButtonOptions {
  // 1. Reactive inputs
  type?: Source<ButtonType>
  disabled?: Source<boolean | undefined>
  focusableWhenDisabled?: Source<boolean | undefined>
  loading?: Source<boolean>
  pendingAnnouncement?: Source<string>
  /** Optional consumer attrs forwarded directly into `@ui-sdk` `handle.slot` (`takeOwnId` & `yieldToAuthor`). */
  attrs?: Source<Record<string, unknown> | undefined>
  /** Optional host-level slot attribute extensions (e.g. `data-slot`, fallback `aria-label`, extra listeners) merged safely via `useSlot`. */
  extend?: Source<SlotExtendAttrs | undefined>

  // 2. Pure TS callbacks
  onClick?: (event: MouseEvent, context: ButtonClickContext) => void
}

export interface UseButtonReturn {
  rootBindings: ComputedRef<Record<string, unknown>>
  isDisabled: ComputedRef<boolean>
  isPending: ComputedRef<boolean>
  isLoading: ComputedRef<boolean>
  focus: () => void
  blur: () => void
}

/**
 * Internal pure-behavior Button composable (component-architecture.md §1.3 & §6.2).
 *
 * Intentionally decoupled from `buttonVariants` and CSS classes so host-owned
 * micro-controls (e.g. DialogClose, AlertClose, InputClear) can reuse exact
 * `@ui-sdk/core/button` press, `<fieldset disabled>`, `takeOwnId`, `yieldToAuthor`,
 * and `wait()` semantics while binding their own host classes in the view layer.
 */
export function useButton(options: UseButtonOptions = {}): UseButtonReturn {
  const [el, setEl] = useElementRef<HTMLElement>()
  const pendingCount = ref(0)

  const handle = usePrimitive(buttonPrimitive, () => ({
    disabled: toValue(options.disabled),
    focusableWhenDisabled: toValue(options.focusableWhenDisabled),
    type: toValue(options.type) ?? 'button',
    pendingAnnouncement: toValue(options.pendingAnnouncement) ?? 'Loading',
    action(event) {
      if (Boolean(toValue(options.loading)) || pendingCount.value > 0) {
        event?.preventDefault()
        return
      }

      const trackedPromises: Promise<unknown>[] = []
      const context: ButtonClickContext = {
        wait<T>(task: Promise<T> | (() => Promise<T>)): Promise<T> {
          const promise = typeof task === 'function'
            ? task()
            : task
          pendingCount.value += 1
          trackedPromises.push(promise)

          promise.then(noop, noop).finally(() => {
            pendingCount.value = Math.max(0, pendingCount.value - 1)
          })

          return promise
        },
      }

      options.onClick?.(event as MouseEvent, context)

      if (trackedPromises.length === 0)
        return

      if (trackedPromises.length === 1)
        return trackedPromises[0]!.then(noop, noop)

      return Promise.allSettled(trackedPromises).then(noop)
    },
  }))

  const isDisabled = computed(() => handle.state.disabled)
  const isPending = computed(() => pendingCount.value > 0 || handle.state.pending)
  const isLoading = computed(() => Boolean(toValue(options.loading)) || isPending.value)

  const rootBindings = useSlot(handle, 'root', () => {
    const loading = isLoading.value
    const hostExtend = toValue(options.extend)
    const baseExtend: SlotExtendAttrs = {
      'ref': setEl,
      'data-loading': dataAttr(loading),
      'aria-busy': ariaAttr(loading),
      'aria-disabled': ariaAttr(loading && !isDisabled.value),
    }

    return {
      attrs: toValue(options.attrs),
      extend: hostExtend
        ? [baseExtend, hostExtend]
        : baseExtend,
    }
  })

  function focus(): void {
    el.value?.focus()
  }

  function blur(): void {
    el.value?.blur()
  }

  return {
    rootBindings,
    isDisabled,
    isPending,
    isLoading,
    focus,
    blur,
  }
}
