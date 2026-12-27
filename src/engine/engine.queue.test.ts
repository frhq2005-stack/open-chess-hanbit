import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Engine } from './engine'

/** A worker that answers the handshake and otherwise says what the test tells it to. */
class FakeWorker {
  static made: FakeWorker[] = []
  onmessage: ((e: MessageEvent) => void) | null = null
  onerror: ((e: ErrorEvent) => void) | null = null
  posted: string[] = []
  terminated = false

  constructor(readonly url: string) {
    FakeWorker.made.push(this)
  }

  postMessage(msg: string) {
    this.posted.push(msg)
    if (msg === 'uci') queueMicrotask(() => this.say('uciok'))
    if (msg === 'isready') queueMicrotask(() => this.say('readyok'))
  }

  say(line: string) {
    if (!this.terminated) this.onmessage?.({ data: line } as MessageEvent)
  }

  terminate() {
    this.terminated = true
  }

  last(word: string) {
    return [...this.posted].reverse().find((m) => m.startsWith(word))
  }
}

const settle = async () => {
  for (let i = 0; i < 50; i++) await Promise.resolve()
}

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

beforeEach(() => {
  FakeWorker.made = []
  vi.stubGlobal('Worker', FakeWorker)
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Engine queue/cancel/throttle (T-012)', () => {
  it('serializes searches: next go is sent only after previous bestmove', async () => {
    const engine = new Engine()
    await settle()
    const [w] = FakeWorker.made
    // first search
    const p1 = engine.search(START, { depth: 10 })
    await settle()
    expect(w.last('go')).toBe('go depth 10')
    // second search arrives while first is running -> stop sent, but new go must wait for bestmove
    const p2 = engine.search(START, { depth: 5 })
    await settle()
    // stop was sent
    expect(w.posted.filter((m) => m === 'stop').length).toBeGreaterThanOrEqual(1)
    // but no second "go depth 5" yet (first hasn't answered bestmove)
    const goDepth5Before = w.posted.filter((m) => m === 'go depth 5').length
    expect(goDepth5Before).toBe(0)
    // first answers with bestmove (stopped)
    w.say('bestmove e2e4 ponder e7e5')
    await settle()
    const r1 = await p1
    expect(r1.stopped).toBe(true)
    // now second search can run
    await settle()
    expect(w.posted.filter((m) => m === 'go depth 5').length).toBe(1)
    w.say('bestmove d2d4 ponder d7d5')
    const r2 = await p2
    expect(r2.bestmove).toBe('d2d4')
    expect(r2.stopped).toBeUndefined()
  })

  it('cancels a running search when a new one is requested', async () => {
    const engine = new Engine()
    await settle()
    const [w] = FakeWorker.made
    const p1 = engine.search(START, { depth: 20 })
    await settle()
    const p2 = engine.search(START, { depth: 1 })
    await settle()
    // answer the stopped first search
    w.say('bestmove e2e4')
    const r1 = await p1
    expect(r1.stopped).toBe(true)
    // answer the second
    await settle()
    w.say('info depth 1 score cp 20 pv d2d4')
    w.say('bestmove d2d4')
    const r2 = await p2
    expect(r2.bestmove).toBe('d2d4')
  })

  it('throttles info callbacks to at most ~4 per second', async () => {
    const engine = new Engine()
    await settle()
    const [w] = FakeWorker.made
    const onInfo = vi.fn()
    const p = engine.search(START, { depth: 20, onInfo })
    await settle()
    // simulate 20 info updates arriving within 1 second (every 50ms)
    for (let d = 1; d <= 20; d++) {
      w.say(`info depth ${d} multipv 1 score cp ${d} pv e2e4`)
      await vi.advanceTimersByTimeAsync(50)
    }
    // should be throttled: first immediate + ~4 more in 950ms = 5 max in 1s window
    expect(onInfo.mock.calls.length).toBeLessThanOrEqual(6)
    expect(onInfo.mock.calls.length).toBeGreaterThanOrEqual(2)
    // finish the search
    w.say('bestmove e2e4')
    await settle()
    const r = await p
    expect(r.bestmove).toBe('e2e4')
  })
})
