import { describe, expect, test } from 'bun:test'
import { insertBlockAfterToolResults } from '../contentArray.js'

describe('insertBlockAfterToolResults', () => {
  test('inserts after last tool_result block', () => {
    const content = [
      { type: 'tool_result', content: 'result1' },
      { type: 'tool_result', content: 'result2' },
      { type: 'text', text: 'hello' },
    ]
    const block = { type: 'text', text: 'inserted' }
    insertBlockAfterToolResults(content, block)
    expect(content).toEqual([
      { type: 'tool_result', content: 'result1' },
      { type: 'tool_result', content: 'result2' },
      { type: 'text', text: 'inserted' },
      { type: 'text', text: 'hello' },
    ])
  })

  test('appends text continuation when inserted block is last', () => {
    const content = [
      { type: 'tool_result', content: 'result1' },
    ]
    const block = { type: 'image', url: 'http://example.com' }
    insertBlockAfterToolResults(content, block)
    expect(content).toEqual([
      { type: 'tool_result', content: 'result1' },
      { type: 'image', url: 'http://example.com' },
      { type: 'text', text: '.' },
    ])
  })

  test('inserts before last block when no tool_result exists', () => {
    const content = [
      { type: 'text', text: 'first' },
      { type: 'text', text: 'last' },
    ]
    const block = { type: 'text', text: 'inserted' }
    insertBlockAfterToolResults(content, block)
    expect(content).toEqual([
      { type: 'text', text: 'first' },
      { type: 'text', text: 'inserted' },
      { type: 'text', text: 'last' },
    ])
  })

  test('inserts at index 0 for empty content with no tool_results', () => {
    const content: unknown[] = [{ type: 'text', text: 'only' }]
    const block = { type: 'text', text: 'inserted' }
    insertBlockAfterToolResults(content, block)
    expect(content).toEqual([
      { type: 'text', text: 'inserted' },
      { type: 'text', text: 'only' },
    ])
  })

  test('handles empty content array with no tool_results', () => {
    const content: unknown[] = []
    const block = { type: 'text', text: 'inserted' }
    insertBlockAfterToolResults(content, block)
    expect(content).toEqual([{ type: 'text', text: 'inserted' }])
  })

  test('handles multiple tool_results interspersed with other blocks', () => {
    const content = [
      { type: 'text', text: 'intro' },
      { type: 'tool_result', content: 'r1' },
      { type: 'text', text: 'middle' },
      { type: 'tool_result', content: 'r2' },
      { type: 'text', text: 'end' },
    ]
    const block = { type: 'text', text: 'new' }
    insertBlockAfterToolResults(content, block)
    expect(content[4]).toEqual({ type: 'text', text: 'new' })
    expect(content[3]).toEqual({ type: 'tool_result', content: 'r2' })
  })
})
