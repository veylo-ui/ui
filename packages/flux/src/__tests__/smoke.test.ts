import type { StreamMessage } from '../index'
import { describe, expect, it } from 'vitest'
import { STREAM_STATUSES } from '../index'

describe('@veylo-ui/flux contracts', () => {
  it('defines protocol-neutral streaming message types', () => {
    const message: StreamMessage = {
      id: 'msg-1',
      role: 'assistant',
      parts: [
        { type: 'reasoning', text: 'Planning response...', durationMs: 320 },
        { type: 'text', text: 'Hello from streaming UI.' },
      ],
    }

    expect(STREAM_STATUSES).toContain('streaming')
    expect(message.parts).toHaveLength(2)
  })
})
