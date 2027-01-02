/**
 * Throttle calls to at most once per `intervalMs`, always calling with the latest args.
 * The first call goes through immediately; later calls within the window schedule one
 * trailing call with the latest args. `flush()` cancels any pending trailing call.
 */
/** Minimum interval between info callbacks (3-5/sec per spec 19.2). */
export const INFO_THROTTLE_MS = 250

export function throttleLatest<A extends unknown[]>(fn: (...args: A) => void, intervalMs: number): { call: (...args: A) => void; flush: () => void } {
  let last = -Infinity
  let timer: ReturnType<typeof setTimeout> | null = null
  let pending: A | null = null

  const flush = () => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    pending = null
  }

  const call = (...args: A) => {
    const now = Date.now()
    const wait = intervalMs - (now - last)
    if (wait <= 0) {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      pending = null
      last = now
      fn(...args)
      return
    }
    pending = args
    if (!timer) {
      timer = setTimeout(() => {
        timer = null
        const argsToSend = pending
        pending = null
        if (argsToSend) {
          last = Date.now()
          fn(...argsToSend)
        }
      }, wait)
    }
  }

  return { call, flush }
}
