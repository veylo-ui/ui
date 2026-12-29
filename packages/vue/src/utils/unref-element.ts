import type { ComponentPublicInstance, MaybeRefOrGetter } from 'vue'
import { Fragment, toValue } from 'vue'

/** Numeric `Node.ELEMENT_NODE` constant (SSR-safe without referencing browser global `Node`). */
const ELEMENT_NODE = 1

export type MaybeElement = Element | ComponentPublicInstance | null | undefined

export type MaybeElementRef<T extends Element = HTMLElement> = MaybeRefOrGetter<
  T | ComponentPublicInstance | null | undefined
>

interface InternalVNode {
  type?: unknown
  el?: unknown
  anchor?: unknown
  component?: { subTree?: InternalVNode }
}

interface InternalComponentInstance {
  subTree?: InternalVNode
  vnode?: { props?: Record<string, unknown> | null }
}

interface VueComponentLike {
  $el?: unknown
  $?: InternalComponentInstance
}

function isElementNode(value: unknown): value is Element {
  return Boolean(
    value
    && typeof value === 'object'
    && 'nodeType' in value
    && (value as { nodeType?: unknown }).nodeType === ELEMENT_NODE,
  )
}

function findFragmentElement(instance: VueComponentLike): Element | null {
  let tree = instance.$?.subTree
  while (tree?.component)
    tree = tree.component.subTree

  if (!tree || tree.type !== Fragment)
    return null

  const targetSlot = instance.$?.vnode?.props?.['data-slot']
  let firstElement: Element | null = null

  for (
    let node = tree.el as { nodeType?: number, nextSibling?: unknown, getAttribute?: (name: string) => string | null } | null;
    node && node !== tree.anchor;
    node = (node.nextSibling as typeof node) ?? null
  ) {
    if (node.nodeType !== ELEMENT_NODE)
      continue

    if (typeof targetSlot === 'string' && node.getAttribute?.('data-slot') === targetSlot)
      return node as unknown as Element

    firstElement ??= node as unknown as Element
  }

  return firstElement
}

/**
 * Unwraps a Vue `Ref`, getter, component public instance (including Fragment-root
 * components such as wrapper links), or raw DOM node into a concrete `Element | null`.
 *
 * 100% SSR-safe (never references browser globals like `Node` or `HTMLElement`).
 */
export function unrefElement<T extends Element = HTMLElement>(
  target: MaybeElementRef<T> | unknown,
): T | null {
  const raw = toValue(target as MaybeElementRef<T>)
  if (!raw || typeof raw !== 'object')
    return null

  if (isElementNode(raw))
    return raw as T

  if ('$el' in raw) {
    const component = raw as VueComponentLike
    if (isElementNode(component.$el))
      return component.$el as T

    return findFragmentElement(component) as T | null
  }

  return null
}
