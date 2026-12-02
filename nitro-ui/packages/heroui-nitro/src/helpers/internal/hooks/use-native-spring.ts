/** A Reanimated spring config (`damping`, `stiffness`, `mass`). */
export interface SpringConfig {
  damping?: number;
  stiffness?: number;
  mass?: number;
}

/**
 * Converts a Reanimated spring to NitroUI's `animateSpring(duration, dampingRatio)`. The duration
 * is the time to settle within 1% (NitroUI treats it as a settling-time hint on Android); the
 * ratio is capped at 1 because both platforms take a ratio up to critical damping.
 */
export function toNativeSpring(config: Required<SpringConfig>) {
  const { damping, stiffness, mass } = config;
  const omega = Math.sqrt(stiffness / mass);
  const ratio = damping / (2 * Math.sqrt(stiffness * mass));
  // Slowest decaying mode: ζω when underdamped, ω(ζ − √(ζ² − 1)) when overdamped.
  const decay = ratio < 1 ? ratio * omega : omega * (ratio - Math.sqrt(ratio * ratio - 1));
  return { duration: Math.min(2, 4.6 / decay), dampingRatio: Math.min(ratio, 1) };
}
