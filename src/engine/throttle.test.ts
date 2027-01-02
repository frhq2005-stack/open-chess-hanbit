import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { throttleLatest } from './throttle'

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(0) })
afterEach(() => { vi.useRealTimers() })

describe('throttleLatest', () => {
  it('calls immediately, then throttles, then delivers the latest trailing call', () => {
    const fn = vi.fn()
    const t = throttleLatest(fn, 250)
    t.call(1)
    t.call(2) // within window -> scheduled
    t.call(3) // replaces pending
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith(1)
    vi.advanceTimersByTime(250)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith(3)
  })

  it('allows a call after the interval', () => {
    const fn = vi.fn()
    const t = throttleLatest(fn, 250)
    t.call('a')
    vi.advanceTimersByTime(250)
    t.call('b')
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('flush cancels a pending trailing call', () => {
    const fn = vi.fn()
    const t = throttleLatest(fn, 250)
    t.call(1)
    t.call(2)
    t.flush()
    vi.advanceTimersByTime(500)
    expect(fn).toHaveBeenCalledTimes(1)
  })
})
