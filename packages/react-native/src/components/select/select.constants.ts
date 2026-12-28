import type { MotionDefaults } from '../../helpers/internal/motion';
import type { SelectTriggerIndicatorChannel } from './select.types';

/**
 * Display names for the Select components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.Select.Root',
  TRIGGER: 'HeroUINative.Select.Trigger',
  TRIGGER_BACKGROUND: 'HeroUINative.Select.TriggerBackground',
  VALUE: 'HeroUINative.Select.Value',
  PORTAL: 'HeroUINative.Select.Portal',
  OVERLAY: 'HeroUINative.Select.Overlay',
  CONTENT: 'HeroUINative.Select.Content',
  CONTENT_BACKGROUND: 'HeroUINative.Select.ContentBackground',
  ITEM: 'HeroUINative.Select.Item',
  ITEM_LABEL: 'HeroUINative.Select.ItemLabel',
  ITEM_DESCRIPTION: 'HeroUINative.Select.ItemDescription',
  ITEM_INDICATOR: 'HeroUINative.Select.ItemIndicator',
  LIST_LABEL: 'HeroUINative.Select.ListLabel',
  CLOSE: 'HeroUINative.Select.Close',
  TRIGGER_INDICATOR: 'HeroUINative.Select.TriggerIndicator',
  CHEVRON_DOWN_ICON: 'HeroUINative.Select.ChevronDownIcon',
} as const;

/**
 * Default icon size for the indicator
 */
export const DEFAULT_ICON_SIZE = 16;

/**
 * Trigger indicator: the chevron's rotation. v1's spring (stiffness 1000,
 * damping 140, mass 4) as a period and a bounce, rounded to 5 ms
 * (397.4 → 395).
 */
export const TRIGGER_INDICATOR_MOTION: MotionDefaults<SelectTriggerIndicatorChannel> =
  {
    transform: { duration: 395, bounce: -0.1 },
  };

/** Item: no tuned channel; every change runs on the base timing */
export const ITEM_MOTION: MotionDefaults<never> = {};

/**
 * Default offset from trigger element
 */
export const DEFAULT_OFFSET = 8;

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
