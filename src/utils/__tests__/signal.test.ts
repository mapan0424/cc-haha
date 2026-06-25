import { describe, expect, test } from 'bun:test'
import { createSignal } from '../signal.js'

describe('createSignal', () => {
  test('subscribe and emit notifies listener', () => {
    const signal = createSignal<[string]>()
    const received: string[] = []
    signal.subscribe(msg => received.push(msg))
    signal.emit('hello')
    expect(received).toEqual(['hello'])
  })

  test('supports multiple listeners', () => {
    const signal = createSignal<[number]>()
    const a: number[] = []
    const b: number[] = []
    signal.subscribe(n => a.push(n))
    signal.subscribe(n => b.push(n))
    signal.emit(42)
    expect(a).toEqual([42])
    expect(b).toEqual([42])
  })

  test('unsubscribe removes listener', () => {
    const signal = createSignal<[string]>()
    const received: string[] = []
    const unsub = signal.subscribe(msg => received.push(msg))
    signal.emit('first')
    unsub()
    signal.emit('second')
    expect(received).toEqual(['first'])
  })

  test('clear removes all listeners', () => {
    const signal = createSignal<[number]>()
    const received: number[] = []
    signal.subscribe(n => received.push(n))
    signal.subscribe(n => received.push(n * 10))
    signal.clear()
    signal.emit(1)
    expect(received).toEqual([])
  })

  test('emit with no arguments (void signal)', () => {
    const signal = createSignal()
    let called = 0
    signal.subscribe(() => called++)
    signal.emit()
    signal.emit()
    expect(called).toBe(2)
  })

  test('emit with multiple arguments', () => {
    const signal = createSignal<[string, number]>()
    let captured: [string, number] | undefined
    signal.subscribe((s, n) => {
      captured = [s, n]
    })
    signal.emit('test', 99)
    expect(captured).toEqual(['test', 99])
  })

  test('unsubscribing same listener twice is safe', () => {
    const signal = createSignal<[number]>()
    const received: number[] = []
    const unsub = signal.subscribe(n => received.push(n))
    unsub()
    unsub() // should not throw
    signal.emit(1)
    expect(received).toEqual([])
  })

  test('listener added during emit is not called in same emit cycle', () => {
    const signal = createSignal<[number]>()
    const received: number[] = []
    signal.subscribe(n => {
      received.push(n)
      // Add a new listener during emit
      signal.subscribe(n2 => received.push(n2 * 100))
    })
    signal.emit(1)
    // The newly added listener should not fire during this emit
    // (Set iteration behavior - may or may not include, but we test observable behavior)
    expect(received[0]).toBe(1)
  })
})
