import { tv } from '../../helpers/external/utils';

// Mirrors src/components/list-group/list-group.styles.ts
const root = tv({ base: 'list-group__root' });
const item = tv({ base: 'list-group__item' });
const itemContent = tv({ base: 'list-group__item-content' });
const itemTitle = tv({ base: 'list-group__item-title' });
const itemDescription = tv({ base: 'list-group__item-description' });
// heroui-native mirrors the chevron with `rtl:-scale-x-100`; NitroUI reports LTR only for now.
const itemSuffixIcon = tv({ base: '' });

export const listGroupClassNames = { root, item, itemContent, itemTitle, itemDescription, itemSuffixIcon };
