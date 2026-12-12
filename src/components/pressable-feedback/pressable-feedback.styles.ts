import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const root = tv({
  base: 'pressable-feedback__root',
});

/**
 * Highlight overlay: transparent at rest and its color while pressed
 * (`data-pressed`), so a `bg-*` class sets the color and its alpha the
 * strength.
 */
const highlight = tv({
  base: 'pressable-feedback__highlight',
});

/**
 * Ripple slots:
 * - `container`: absolute fill that catches the touches
 * - `ripple`: the wave. Its background color is read and drawn as a radial
 *   gradient from the touch point; its size, position and opacity follow
 *   the wave
 */
const ripple = tv({
  slots: {
    container: 'pressable-feedback__ripple-container',
    ripple: 'pressable-feedback__ripple',
  },
});

export const pressableFeedbackClassNames = combineStyles({
  root,
  highlight,
  ripple,
});

export const pressableFeedbackStyleSheet = StyleSheet.create({
  root: {
    borderCurve: 'continuous',
  },
});

export type RippleSlots = keyof ReturnType<typeof ripple>;
