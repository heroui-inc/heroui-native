import { FadeOut } from 'react-native-reanimated';
import type {
  MotionDefaults,
  MotionPresenceDefaults,
} from '../../helpers/internal/motion';
import type {
  SubMenuContentChannel,
  SubMenuRootChannel,
  SubMenuTriggerIndicatorChannel,
} from './sub-menu.types';

/**
 * Display names for the SubMenu components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.SubMenu.Root',
  BACKGROUND: 'HeroUINative.SubMenu.Background',
  TRIGGER: 'HeroUINative.SubMenu.Trigger',
  TRIGGER_INDICATOR: 'HeroUINative.SubMenu.TriggerIndicator',
  CONTENT: 'HeroUINative.SubMenu.Content',
};

/** Default icon size for the trigger indicator chevron */
export const DEFAULT_INDICATOR_ICON_SIZE = 16;

/**
 * Space above the content while open, before the root has resolved its own
 * `data-[open=true]` padding (the content is hidden then)
 */
export const DEFAULT_ROOT_CONTENT_PADDING_TOP = 12;

/**
 * Trigger: no tuned channels; its dim while another sub-menu is open, and
 * any state class the app adds, animate on the base timing (200 ms,
 * `ease-out`).
 */
export const TRIGGER_MOTION: MotionDefaults<never> = {};

/**
 * Trigger indicator: the chevron's turn. v1's spring (stiffness 1000,
 * damping 140, mass 4) as a period and a bounce, rounded to 5 ms
 * (397.4 → 395).
 */
export const TRIGGER_INDICATOR_MOTION: MotionDefaults<SubMenuTriggerIndicatorChannel> =
  {
    transform: { duration: 395, bounce: -0.1 },
  };

/**
 * Root: the expansion over the menu (height, margins and padding). v1's
 * spring (stiffness 950, damping 100, mass 3) as a period and a bounce,
 * rounded to 5 ms (353.1 → 355).
 */
const ROOT_SPRING = { duration: 355, bounce: 0.06 };

export const ROOT_MOTION: MotionDefaults<SubMenuRootChannel> = {
  height: ROOT_SPRING,
  marginTop: ROOT_SPRING,
  marginBottom: ROOT_SPRING,
  marginLeft: ROOT_SPRING,
  marginRight: ROOT_SPRING,
  paddingLeft: ROOT_SPRING,
  paddingRight: ROOT_SPRING,
  paddingTop: ROOT_SPRING,
};

/**
 * The default background's exit: it fades while the root collapses instead
 * of leaving the items behind it bare in one frame. Roughly the root's
 * settle time.
 */
export const BACKGROUND_PRESENCE: MotionPresenceDefaults = {
  exiting: {
    create: () => FadeOut.createInstance(),
    motion: { duration: 200 },
  },
};

/**
 * Content: its fade on open and close. v1's `withTiming` without an easing
 * used Reanimated's default curve, the motion default.
 */
export const CONTENT_MOTION: MotionDefaults<SubMenuContentChannel> = {
  opacity: { duration: 150 },
};
