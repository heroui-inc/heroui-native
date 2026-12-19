import { tv } from '../../helpers/external/utils';

// Mirrors src/components/card/card.styles.ts (root/body/footer have no BEM classes there).
const root = tv({ base: 'gap-3' });
const header = tv({ base: 'card__header' });
const body = tv({ base: '' });
const footer = tv({ base: 'flex-row gap-2' });
const label = tv({ base: 'card__label' });
const description = tv({ base: 'card__description' });

export const cardClassNames = { root, header, body, footer, label, description };
