import { tv } from '../../helpers/external/utils';

// Mirrors src/components/sub-menu/sub-menu.styles.ts. heroui-native expands the root in place
// (absolute, z-50); NitroUI has no z-order, so the open sub-menu is a panel in the root portal.

/** The open panel: heroui-native's `sub-menu__root` surface; position and size are set natively. */
const panel = tv({ base: 'bg-overlay rounded-3xl overflow-hidden' });

/** Trigger styled as a menu item row. */
const trigger = tv({
  base: 'sub-menu__trigger',
  variants: {
    isDisabled: { true: 'sub-menu__trigger--is-disabled', false: '' },
    isOtherSubMenuOpen: { true: 'sub-menu__trigger--is-other-sub-menu-open', false: '' },
  },
});

const triggerIndicator = tv({ base: 'sub-menu__trigger-indicator' });

/** `sub-menu__content` without its absolute position: in the panel it sits under the trigger. */
const content = tv({ base: 'px-1.5 pb-3' });

export const subMenuClassNames = { panel, trigger, triggerIndicator, content };
