import { describe, expect, test } from 'bun:test'
import { count, intersperse, uniq } from '../array.js'

describe('intersperse', () => {
  test('returns empty array for empty input', () => {
    expect(intersperse([], () => 'sep')).toEqual([])
  })

  test('returns single-element array unchanged', () => {
    expect(intersperse(['a'], () => ',')).toEqual(['a'])
  })

  test('inserts separator between elements', () => {
    expect(intersperse(['a', 'b', 'c'], () => ',')).toEqual([
      'a',
      ',',
      'b',
      ',',
      'c',
    ])
  })

  test('separator function receives the index', () => {
    const result = intersperse(['a', 'b', 'c'], i => `sep${i}`)
    expect(result).toEqual(['a', 'sep1', 'b', 'sep2', 'c'])
  })

  test('works with number arrays', () => {
    expect(intersperse([1, 2, 3], () => 0)).toEqual([1, 0, 2, 0, 3])
  })
})

describe('count', () => {
  test('returns 0 for empty array', () => {
    expect(count([], () => true)).toBe(0)
  })

  test('counts elements matching predicate', () => {
    expect(count([1, 2, 3, 4, 5], x => x > 3)).toBe(2)
  })

  test('counts all elements when predicate always true', () => {
    expect(count([1, 2, 3], () => true)).toBe(3)
  })

  test('returns 0 when no elements match', () => {
    expect(count([1, 2, 3], x => x > 10)).toBe(0)
  })

  test('works with string arrays', () => {
    expect(count(['foo', 'bar', 'baz'], s => s.startsWith('b'))).toBe(2)
  })

  test('treats falsy return values as non-matching', () => {
    expect(count([0, 1, '', 'a', null, true], x => x)).toBe(3)
  })
})

describe('uniq', () => {
  test('returns empty array for empty input', () => {
    expect(uniq([])).toEqual([])
  })

  test('removes duplicate numbers', () => {
    expect(uniq([1, 2, 2, 3, 1, 3])).toEqual([1, 2, 3])
  })

  test('removes duplicate strings', () => {
    expect(uniq(['a', 'b', 'a', 'c', 'b'])).toEqual(['a', 'b', 'c'])
  })

  test('preserves order of first occurrence', () => {
    expect(uniq([3, 1, 2, 1, 3])).toEqual([3, 1, 2])
  })

  test('works with Set input', () => {
    const s = new Set([1, 2, 3])
    expect(uniq(s)).toEqual([1, 2, 3])
  })

  test('handles single element', () => {
    expect(uniq([42])).toEqual([42])
  })
})
