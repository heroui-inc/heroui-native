import type { AvatarSize } from './avatar.types';

/**
 * Display names for Avatar components
 */
export const AVATAR_DISPLAY_NAME = {
  ROOT: 'HeroUINitro.Avatar',
  IMAGE: 'HeroUINitro.Avatar.Image',
  FALLBACK: 'HeroUINitro.Avatar.Fallback',
  BACKGROUND: 'HeroUINitro.Avatar.Background',
};

export const AVATAR_DEFAULT_ICON_SIZE: Record<AvatarSize, number> = {
  sm: 14,
  md: 16,
  lg: 20,
};
