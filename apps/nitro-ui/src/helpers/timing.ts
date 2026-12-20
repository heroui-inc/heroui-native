import { useEffect, useRef } from 'react'

/** CSS-style cubic bezier, like Reanimated's `Easing.bezier`. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const coordinate = (t: number, p1: number, p2: number) =>
    3 * (1 - t) * (1 - t) * t * p1 + 3 * (1 - t) * t * t * p2 + t * t * t
  const slope = (t: number, p1: number, p2: number) =>
    3 * (1 - t) * (1 - t) * p1 + 6 * (1 - t) * t * (p2 - p1) + 3 * t * t * (1 - p2)
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    // Newton's method finds the curve parameter for this x.
    let t = x
    for (let i = 0; i < 8; i++) {
      const error = coordinate(t, x1, x2) - x
      const derivative = slope(t, x1, x2)
      if (Math.abs(error) < 1e-5 || derivative === 0) break
      t -= error / derivative
    }
    return coordinate(t, y1, y2)
  }
}

/** Reanimated's `Easing.ease` is `bezier(0.42, 0, 1, 1)`; `Easing.out(f)` is `t => 1 - f(1 - t)`. */
const ease = bezier(0.42, 0, 1, 1)
export const easeOut = (t: number) => 1 - ease(1 - t)

/**
 * `withTiming(target, { duration, easing })` for NitroUI: animates a 0–1 value on every frame
 * and hands it to `onFrame`, which sets native view properties directly (opacity, scale,
 * rotation), like a Reanimated `useAnimatedStyle` worklet. NitroUI runs JS on the main
 * thread, so per-frame native calls need no bridge.
 */
export function useTiming(
  target: number,
  { duration, easing }: { duration: number; easing: (t: number) => number },
  onFrame: (value: number) => void,
) {
  const value = useRef(target)
  const latestOnFrame = useRef(onFrame)
  latestOnFrame.current = onFrame

  useEffect(() => {
    const from = value.current
    if (from === target) {
      latestOnFrame.current(target)
      return
    }
    const start = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, (now - start) / duration)
      value.current = from + (target - from) * easing(progress)
      latestOnFrame.current(value.current)
      if (progress < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [target, duration, easing])
}
