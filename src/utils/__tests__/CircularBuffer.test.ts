import { describe, expect, test } from 'bun:test'
import { CircularBuffer } from '../CircularBuffer.js'

describe('CircularBuffer', () => {
  test('starts empty', () => {
    const buf = new CircularBuffer<number>(3)
    expect(buf.length()).toBe(0)
    expect(buf.toArray()).toEqual([])
  })

  test('add() stores items up to capacity', () => {
    const buf = new CircularBuffer<number>(3)
    buf.add(1)
    buf.add(2)
    expect(buf.length()).toBe(2)
    expect(buf.toArray()).toEqual([1, 2])
  })

  test('evicts oldest item when full', () => {
    const buf = new CircularBuffer<number>(3)
    buf.add(1)
    buf.add(2)
    buf.add(3)
    buf.add(4)
    expect(buf.length()).toBe(3)
    expect(buf.toArray()).toEqual([2, 3, 4])
  })

  test('wraps around multiple times', () => {
    const buf = new CircularBuffer<number>(2)
    buf.add(1)
    buf.add(2)
    buf.add(3)
    buf.add(4)
    buf.add(5)
    expect(buf.toArray()).toEqual([4, 5])
  })

  test('addAll() adds multiple items', () => {
    const buf = new CircularBuffer<number>(4)
    buf.addAll([10, 20, 30])
    expect(buf.length()).toBe(3)
    expect(buf.toArray()).toEqual([10, 20, 30])
  })

  test('addAll() evicts when exceeding capacity', () => {
    const buf = new CircularBuffer<number>(3)
    buf.addAll([1, 2, 3, 4, 5])
    expect(buf.length()).toBe(3)
    expect(buf.toArray()).toEqual([3, 4, 5])
  })

  test('getRecent() returns last N items', () => {
    const buf = new CircularBuffer<number>(5)
    buf.addAll([1, 2, 3, 4, 5])
    expect(buf.getRecent(3)).toEqual([3, 4, 5])
    expect(buf.getRecent(1)).toEqual([5])
  })

  test('getRecent() returns fewer items when buffer has less', () => {
    const buf = new CircularBuffer<number>(5)
    buf.add(1)
    buf.add(2)
    expect(buf.getRecent(10)).toEqual([1, 2])
  })

  test('getRecent() works after wrap-around', () => {
    const buf = new CircularBuffer<number>(3)
    buf.addAll([1, 2, 3, 4, 5])
    expect(buf.getRecent(2)).toEqual([4, 5])
    expect(buf.getRecent(3)).toEqual([3, 4, 5])
  })

  test('clear() resets the buffer', () => {
    const buf = new CircularBuffer<number>(3)
    buf.addAll([1, 2, 3])
    buf.clear()
    expect(buf.length()).toBe(0)
    expect(buf.toArray()).toEqual([])
  })

  test('works with string type', () => {
    const buf = new CircularBuffer<string>(2)
    buf.add('hello')
    buf.add('world')
    buf.add('foo')
    expect(buf.toArray()).toEqual(['world', 'foo'])
  })

  test('capacity of 1 keeps only the latest item', () => {
    const buf = new CircularBuffer<number>(1)
    buf.add(1)
    buf.add(2)
    buf.add(3)
    expect(buf.length()).toBe(1)
    expect(buf.toArray()).toEqual([3])
    expect(buf.getRecent(1)).toEqual([3])
  })
})
