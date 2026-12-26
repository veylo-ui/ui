/**
 * @veylo-ui/flux — Protocol-neutral frontend streaming contracts
 * (ai-native-architecture.md §3.1).
 *
 * Zero coupling to any backend SDK; Markdown, LaTeX, and syntax highlighting
 * remain strictly pluggable via slots or optional adapters.
 */

export const STREAM_STATUSES = [
  'idle',
  'submitted',
  'streaming',
  'error',
] as const
export type StreamStatus = (typeof STREAM_STATUSES)[number]

export type MessageRole = 'system' | 'user' | 'assistant'

export interface TextPart {
  readonly type: 'text'
  readonly text: string
}

export interface ReasoningPart {
  readonly type: 'reasoning'
  readonly text: string
  readonly durationMs?: number
}

export interface AttachmentPart {
  readonly type: 'attachment'
  readonly id: string
  readonly name: string
  readonly mediaType: string
  readonly url?: string
}

export type MessagePart = TextPart | ReasoningPart | AttachmentPart

export interface StreamMessage {
  readonly id: string
  readonly role: MessageRole
  readonly parts: readonly MessagePart[]
  readonly createdAt?: Date | string | number
}
