import { FadeIn, FadeOut } from 'react-native-reanimated';
import type { MotionPresenceDefaults } from '../../helpers/internal/motion';

/**
 * Display names for Description components
 */
export const DISPLAY_NAME = {
  DESCRIPTION: 'HeroUINative.Description',
} as const;

/**
 * Root: with `hideOnInvalid`, fades out as the field turns invalid and back
 * in as it turns valid. v1's `Easing.out(Easing.ease)` is CSS `ease-out`.
 */
export const ROOT_PRESENCE: MotionPresenceDefaults = {
  entering: {
    create: () => FadeIn.createInstance(),
    motion: { duration: 150, easing: 'ease-out' },
  },
  exiting: {
    create: () => FadeOut.createInstance(),
    motion: { duration: 150, easing: 'ease-out' },
  },
};

/** Without `hideOnInvalid` the description never mounts or unmounts on its own */
export const NO_PRESENCE: MotionPresenceDefaults = {};
