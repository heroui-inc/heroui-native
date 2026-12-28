import { tv } from '../../helpers/external/utils';

// Mirrors src/components/pressable-feedback/pressable-feedback.styles.ts.
const root = tv({
  base: 'pressable-feedback__root',
});

const highlight = tv({
  base: 'pressable-feedback__highlight',
});

const ripple = tv({
  slots: {
    container: 'pressable-feedback__ripple-container',
    ripple: 'pressable-feedback__ripple',
  },
});

export const pressableFeedbackClassNames = { root, highlight, ripple };

export type RippleSlots = keyof ReturnType<typeof ripple>;
