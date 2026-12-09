import { cubicBezier } from 'react-native-reanimated';
import type { MotionDefaults } from '../../../helpers/internal/motion';

/**
 * Root: track color and press scale. `ease` matches v1's
 * `Easing.bezier(0.25, 0.1, 0.25, 1)`.
 */
export const ROOT_MOTION: MotionDefaults = {
  properties: ['backgroundColor', 'transform'],
  duration: 175,
  easing: 'ease',
};

/**
 * Thumb: travel and color. A fast-out curve that stands in for v1's
 * overdamped spring (damping 120, stiffness 1600, mass 2).
 */
export const THUMB_MOTION: MotionDefaults = {
  properties: ['backgroundColor', 'transform'],
  duration: 250,
  easing: cubicBezier(0.22, 1, 0.36, 1),
};
