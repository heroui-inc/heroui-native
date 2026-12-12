import {
  POPOVER_CONTENT_MOTION,
  type PopupPopoverContentChannel,
} from '../../helpers/internal/hooks/use-popup-popover-content-motion';
import type { MotionDefaults } from '../../helpers/internal/motion';
import type { MenuItemChannel } from './menu.types';

/**
 * Display names for the Menu components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.Menu.Root',
  TRIGGER: 'HeroUINative.Menu.Trigger',
  PORTAL: 'HeroUINative.Menu.Portal',
  OVERLAY: 'HeroUINative.Menu.Overlay',
  CONTENT: 'HeroUINative.Menu.Content',
  CONTENT_BACKGROUND: 'HeroUINative.Menu.ContentBackground',
  CLOSE: 'HeroUINative.Menu.Close',
  LABEL: 'HeroUINative.Menu.Label',
  GROUP: 'HeroUINative.Menu.Group',
  ITEM: 'HeroUINative.Menu.Item',
  ITEM_TITLE: 'HeroUINative.Menu.ItemTitle',
  ITEM_DESCRIPTION: 'HeroUINative.Menu.ItemDescription',
  ITEM_INDICATOR: 'HeroUINative.Menu.ItemIndicator',
};

/**
 * Default offset from trigger element
 */
export const DEFAULT_OFFSET = 9;

/**
 * Default alignment offset
 */
export const DEFAULT_ALIGN_OFFSET = 0;

/**
 * Default screen edge insets
 */
export const DEFAULT_INSETS = {
  top: 12,
  bottom: 12,
  left: 12,
  right: 12,
};

/**
 * Item: the pressed background and press scale. v1's `withTiming` without an
 * easing used Reanimated's default curve, the motion default.
 */
export const ITEM_MOTION: MotionDefaults<MenuItemChannel> = {
  backgroundColor: { duration: 150 },
  transform: { duration: 150 },
};

/**
 * Content once a sub-menu has opened: the scale behind it. v1's `withSpring`
 * with Reanimated's default config (stiffness 900, damping 120, mass 4) as a
 * period and a bounce, rounded to 5 ms (418.9 → 420). The entrance keeps
 * {@link POPOVER_CONTENT_MOTION}.
 */
export const CONTENT_SUBMENU_MOTION: MotionDefaults<PopupPopoverContentChannel> =
  {
    ...POPOVER_CONTENT_MOTION,
    transform: { duration: 420, bounce: 0 },
  };
