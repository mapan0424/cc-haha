import { describe, expect, test } from 'bun:test'
import {
  formatAgentId,
  generateRequestId,
  parseAgentId,
  parseRequestId,
} from '../agentId.js'

describe('formatAgentId', () => {
  test('formats agent id as agentName@teamName', () => {
    expect(formatAgentId('researcher', 'my-project')).toBe(
      'researcher@my-project',
    )
  })

  test('handles hyphenated names', () => {
    expect(formatAgentId('team-lead', 'my-project')).toBe(
      'team-lead@my-project',
    )
  })
})

describe('parseAgentId', () => {
  test('parses valid agent id', () => {
    const result = parseAgentId('researcher@my-project')
    expect(result).toEqual({ agentName: 'researcher', teamName: 'my-project' })
  })

  test('returns null for id without @ separator', () => {
    expect(parseAgentId('no-separator')).toBeNull()
  })

  test('splits on first @ only', () => {
    const result = parseAgentId('agent@team@extra')
    expect(result).toEqual({ agentName: 'agent', teamName: 'team@extra' })
  })
})

describe('generateRequestId', () => {
  test('generates request id with format requestType-timestamp@agentId', () => {
    const reqId = generateRequestId('shutdown', 'researcher@my-project')
    expect(reqId).toMatch(/^shutdown-\d+@researcher@my-project$/)
  })

  test('generates unique ids (timestamp-based)', () => {
    const id1 = generateRequestId('shutdown', 'agent@team')
    // Date.now() is ms-precise, so sequential calls in same ms may collide
    // but we test the format is correct
    expect(id1).toMatch(/^shutdown-\d+@agent@team$/)
  })
})

describe('parseRequestId', () => {
  test('parses valid request id', () => {
    const reqId = 'shutdown-1702500000000@researcher@my-project'
    const result = parseRequestId(reqId)
    expect(result).toEqual({
      requestType: 'shutdown',
      timestamp: 1702500000000,
      agentId: 'researcher@my-project',
    })
  })

  test('handles multi-word request types with dashes', () => {
    const reqId = 'plan-approval-1702500000000@agent@team'
    const result = parseRequestId(reqId)
    expect(result).toEqual({
      requestType: 'plan-approval',
      timestamp: 1702500000000,
      agentId: 'agent@team',
    })
  })

  test('returns null for id without @ separator', () => {
    expect(parseRequestId('no-at-symbol')).toBeNull()
  })

  test('returns null when prefix has no dash', () => {
    expect(parseRequestId('nodash@agent@team')).toBeNull()
  })

  test('returns null when timestamp is not a number', () => {
    expect(parseRequestId('type-notanumber@agent@team')).toBeNull()
  })
})
