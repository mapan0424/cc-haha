import { describe, expect, test } from 'bun:test'
import { QueryGuard } from '../QueryGuard.js'

describe('QueryGuard', () => {
  test('starts idle', () => {
    const guard = new QueryGuard()
    expect(guard.isActive).toBe(false)
    expect(guard.getSnapshot()).toBe(false)
    expect(guard.generation).toBe(0)
  })

  describe('reserve', () => {
    test('transitions idle → dispatching', () => {
      const guard = new QueryGuard()
      expect(guard.reserve()).toBe(true)
      expect(guard.isActive).toBe(true)
    })

    test('returns false when already dispatching', () => {
      const guard = new QueryGuard()
      guard.reserve()
      expect(guard.reserve()).toBe(false)
    })

    test('returns false when running', () => {
      const guard = new QueryGuard()
      guard.tryStart()
      expect(guard.reserve()).toBe(false)
    })
  })

  describe('cancelReservation', () => {
    test('transitions dispatching → idle', () => {
      const guard = new QueryGuard()
      guard.reserve()
      guard.cancelReservation()
      expect(guard.isActive).toBe(false)
    })

    test('no-op when not dispatching', () => {
      const guard = new QueryGuard()
      guard.cancelReservation() // should not throw
      expect(guard.isActive).toBe(false)
    })
  })

  describe('tryStart', () => {
    test('transitions idle → running', () => {
      const guard = new QueryGuard()
      const gen = guard.tryStart()
      expect(gen).toBe(1)
      expect(guard.isActive).toBe(true)
      expect(guard.generation).toBe(1)
    })

    test('transitions dispatching → running', () => {
      const guard = new QueryGuard()
      guard.reserve()
      const gen = guard.tryStart()
      expect(gen).toBe(1)
      expect(guard.isActive).toBe(true)
    })

    test('returns null when already running', () => {
      const guard = new QueryGuard()
      guard.tryStart()
      expect(guard.tryStart()).toBeNull()
    })

    test('increments generation on each start', () => {
      const guard = new QueryGuard()
      const gen1 = guard.tryStart()!
      guard.end(gen1)
      const gen2 = guard.tryStart()!
      expect(gen2).toBe(2)
    })
  })

  describe('end', () => {
    test('transitions running → idle for current generation', () => {
      const guard = new QueryGuard()
      const gen = guard.tryStart()!
      expect(guard.end(gen)).toBe(true)
      expect(guard.isActive).toBe(false)
    })

    test('returns false for stale generation', () => {
      const guard = new QueryGuard()
      const gen1 = guard.tryStart()!
      guard.forceEnd()
      expect(guard.end(gen1)).toBe(false)
    })

    test('returns false when not running', () => {
      const guard = new QueryGuard()
      expect(guard.end(1)).toBe(false)
    })
  })

  describe('forceEnd', () => {
    test('transitions running → idle and increments generation', () => {
      const guard = new QueryGuard()
      guard.tryStart()
      const genBefore = guard.generation
      guard.forceEnd()
      expect(guard.isActive).toBe(false)
      expect(guard.generation).toBe(genBefore + 1)
    })

    test('transitions dispatching → idle', () => {
      const guard = new QueryGuard()
      guard.reserve()
      guard.forceEnd()
      expect(guard.isActive).toBe(false)
    })

    test('no-op when idle', () => {
      const guard = new QueryGuard()
      const gen = guard.generation
      guard.forceEnd()
      expect(guard.generation).toBe(gen)
    })
  })

  describe('subscribe', () => {
    test('listener is called on state change', () => {
      const guard = new QueryGuard()
      let calls = 0
      guard.subscribe(() => calls++)
      guard.tryStart()
      expect(calls).toBe(1)
    })

    test('unsubscribe stops notifications', () => {
      const guard = new QueryGuard()
      let calls = 0
      const unsub = guard.subscribe(() => calls++)
      guard.reserve()
      expect(calls).toBe(1)
      unsub()
      guard.cancelReservation()
      expect(calls).toBe(1)
    })
  })

  describe('full lifecycle', () => {
    test('reserve → tryStart → end returns to idle', () => {
      const guard = new QueryGuard()
      guard.reserve()
      const gen = guard.tryStart()!
      expect(guard.isActive).toBe(true)
      guard.end(gen)
      expect(guard.isActive).toBe(false)
      // Can start again
      expect(guard.reserve()).toBe(true)
    })
  })
})
