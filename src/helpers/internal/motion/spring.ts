/**
 * Spring solver: a spring described by `duration` + `bounce`, compiled into
 * points for a CSS `linear()` curve plus the time it takes to settle.
 *
 * Ported from Tamagui (`code/core/style-grammar/src/runtime/spring.ts`,
 * https://github.com/tamagui/tamagui), adapted to output Reanimated
 * `linear(...points)` input.
 *
 * MIT License
 *
 * Copyright (c) 2020 Nate Wienert
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

/**
 * - `duration`: the perceived period in ms, the undamped period
 *   `2π / sqrt(stiffness / mass)` (SwiftUI's convention). Not the settle
 *   time: a bouncy spring keeps moving after it.
 * - `bounce`: `0` is critically damped, towards `1` oscillates, negative is
 *   overdamped. Exclusive of -1 and 1.
 */
export interface SpringShape {
  duration: number;
  bounce: number;
}

/** How close to the target counts as settled */
const SETTLE_THRESHOLD = 0.005;

/** Number of `linear()` segments; 40 traces overshoot without visible steps */
const SAMPLE_COUNT = 40;

const TWO_PI = Math.PI * 2;

function bounceToDampingRatio(bounce: number): number {
  return bounce >= 0 ? 1 - bounce : 1 / (1 + bounce);
}

/** Normalized step response at `t` seconds: 0 at rest, 1 at the target */
function springPosition({ duration, bounce }: SpringShape, t: number): number {
  const omega = TWO_PI / (duration / 1000);
  const zeta = bounceToDampingRatio(bounce);
  const wt = omega * t;

  if (zeta < 1) {
    const damped = Math.sqrt(1 - zeta * zeta);
    return (
      1 -
      Math.exp(-zeta * wt) *
        (Math.cos(damped * wt) + (zeta / damped) * Math.sin(damped * wt))
    );
  }

  if (zeta === 1) {
    return 1 - Math.exp(-wt) * (1 + wt);
  }

  const excess = Math.sqrt(zeta * zeta - 1);
  const rootA = omega * (-zeta + excess);
  const rootB = omega * (-zeta - excess);
  return (
    1 -
    (rootB * Math.exp(rootA * t) - rootA * Math.exp(rootB * t)) /
      (rootB - rootA)
  );
}

/**
 * Upper bound of `|position - 1|` at `t` seconds. Monotonically decreasing,
 * so the settle time can be bisected. Bounding the envelope rather than the
 * position matters for bouncy springs, which cross the target repeatedly.
 */
function springEnvelope({ duration, bounce }: SpringShape, t: number): number {
  const omega = TWO_PI / (duration / 1000);
  const zeta = bounceToDampingRatio(bounce);
  const wt = omega * t;

  if (zeta < 1) {
    return Math.exp(-zeta * wt) / Math.sqrt(1 - zeta * zeta);
  }

  if (zeta === 1) {
    return Math.exp(-wt) * (1 + wt);
  }

  const excess = Math.sqrt(zeta * zeta - 1);
  const rootA = omega * (-zeta + excess);
  const rootB = omega * (-zeta - excess);
  const span = rootB - rootA;
  return (
    Math.abs(rootB / span) * Math.exp(rootA * t) +
    Math.abs(rootA / span) * Math.exp(rootB * t)
  );
}

/** Time in ms until the spring stays within the threshold of its target */
function springSettleTime(shape: SpringShape): number {
  let high = shape.duration / 1000;
  for (
    let attempt = 0;
    attempt < 60 && springEnvelope(shape, high) > SETTLE_THRESHOLD;
    attempt++
  ) {
    high *= 2;
  }
  let low = 0;
  for (let step = 0; step < 60; step++) {
    const mid = (low + high) / 2;
    if (springEnvelope(shape, mid) > SETTLE_THRESHOLD) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return high * 1000;
}

export interface SpringCurve {
  /** Evenly spaced progress values for Reanimated `linear(...points)` */
  points: number[];
  /** Transition duration in ms: the real settle time */
  durationMs: number;
}

const cache = new Map<string, SpringCurve>();

/**
 * Compiles a spring into `linear()` points and its settle time.
 * Cached per shape: components call it on render with constant inputs.
 */
export function springToCurve(shape: SpringShape): SpringCurve {
  const key = `${shape.duration}|${shape.bounce}`;
  const cached = cache.get(key);
  if (cached) {
    return cached;
  }

  if (__DEV__ && (shape.bounce <= -1 || shape.bounce >= 1)) {
    console.warn(
      `[HeroUINative] animation bounce must be between -1 and 1 (exclusive), received ${shape.bounce}`
    );
  }
  const safeShape: SpringShape = {
    duration: Math.max(1, shape.duration),
    bounce: Math.min(0.99, Math.max(-0.99, shape.bounce)),
  };

  const durationMs = springSettleTime(safeShape);
  const points: number[] = [];
  for (let index = 0; index <= SAMPLE_COUNT; index++) {
    const t = ((index / SAMPLE_COUNT) * durationMs) / 1000;
    points.push(Math.round(springPosition(safeShape, t) * 10000) / 10000);
  }
  // Pin the ends: sampling error must never leave the value short of target
  points[0] = 0;
  points[points.length - 1] = 1;

  const curve = { points, durationMs: Math.round(durationMs) };
  cache.set(key, curve);
  return curve;
}
