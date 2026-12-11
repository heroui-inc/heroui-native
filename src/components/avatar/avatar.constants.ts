import type {
  MotionCurve,
  MotionDefaults,
} from '../../helpers/internal/motion';
import type { AvatarImageChannel, AvatarSize } from './avatar.types';

/**
 * Display names for Avatar components
 */
export const AVATAR_DISPLAY_NAME = {
  ROOT: 'HeroUINative.Avatar',
  IMAGE: 'HeroUINative.Avatar.Image',
  FALLBACK: 'HeroUINative.Avatar.Fallback',
  BACKGROUND: 'HeroUINative.Avatar.Background',
};

/**
 * Default icon sizes for different avatar sizes
 */
export const AVATAR_DEFAULT_ICON_SIZE: Record<AvatarSize, number> = {
  sm: 14,
  md: 16,
  lg: 20,
};

/**
 * Image: fades in once loaded. v1's `Easing.in(Easing.ease)` is CSS
 * `ease-in`.
 */
export const IMAGE_MOTION: MotionDefaults<AvatarImageChannel> = {
  opacity: { duration: 200, easing: 'ease-in' },
};

/** Fallback: fades in, after `delayMs` */
export const FALLBACK_ENTERING_MOTION: MotionCurve = {
  duration: 200,
  easing: 'ease-in',
};
