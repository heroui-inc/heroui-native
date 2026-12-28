import { tv } from '../../helpers/external/utils';

// Mirrors src/components/popover/popover.styles.ts. The content's shadow is applied natively.
const portal = tv({ base: 'popover__portal' });
const overlay = tv({ base: 'popover__overlay' });

/** Position, scale, translation and opacity are set natively; classes for them have no effect. */
const content = tv({ base: 'popover__content' });

const label = tv({ base: 'popover__label' });
const description = tv({ base: 'popover__description' });
const arrow = tv({ base: 'popover__arrow' });

export const popoverClassNames = { portal, overlay, content, label, description, arrow };
