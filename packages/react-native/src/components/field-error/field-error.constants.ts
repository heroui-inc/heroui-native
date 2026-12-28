import { FadeIn, FadeOut } from 'react-native-reanimated';
import type { MotionPresenceDefaults } from '../../helpers/internal/motion';

/**
 * Display names for the FieldError component parts
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.FieldError',
};

/**
 * Root: fades in as the error appears and out, faster, as it goes. v1's
 * `Easing.out(Easing.ease)` is CSS `ease-out`; its exit took two thirds of
 * the entrance (150 / 1.5 = 100 ms).
 */
export const ROOT_PRESENCE: MotionPresenceDefaults = {
  entering: {
    create: () => FadeIn.createInstance(),
    motion: { duration: 150, easing: 'ease-out' },
  },
  exiting: {
    create: () => FadeOut.createInstance(),
    motion: { duration: 100, easing: 'ease-out' },
  },
};
