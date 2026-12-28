import type { DialogRootRef } from '../components/dialog/dialog.types';
import type {
  MenuContentBottomSheetProps,
  MenuContentDialogProps,
  MenuContentProps,
  MenuRootRef,
} from '../components/menu/menu.types';
import type { PopoverContentProps } from '../components/popover/popover.types';
import type {
  SelectContentDialogProps,
  SelectContentProps,
} from '../components/select/select.types';

/**
 * The content of Popover, Menu and Select takes the props of the popover
 * presentation directly, and those of the dialog and the bottom sheet in
 * `dialogProps` and `bottomSheetProps`. Checked by `yarn typecheck`; at runtime
 * these are plain objects.
 */
describe('popup content props', () => {
  it('takes the popover props directly and the others in their group', () => {
    const popover: PopoverContentProps = {
      placement: 'top',
      align: 'start',
      width: 'trigger',
      dialogProps: { isSwipeable: false, avoidKeyboard: false },
      bottomSheetProps: { detents: ['auto'] },
    };
    const menu: MenuContentProps = {
      placement: 'bottom',
      isScrollable: false,
      dialogProps: { isSwipeable: false },
      bottomSheetProps: { contentContainerClassName: 'px-4' },
    };
    const select: SelectContentProps = {
      width: 'trigger',
      dialogProps: {
        classNames: { wrapper: 'justify-start' },
        styles: { wrapper: { padding: 0 } },
      },
    };

    expect([popover, menu, select]).toHaveLength(3);
  });

  it('rejects a dialog or sheet prop outside its group', () => {
    const swipeable: MenuContentProps = {
      // @ts-expect-error a dialog prop goes in `dialogProps`
      isSwipeable: false,
    };
    const detents: PopoverContentProps = {
      // @ts-expect-error a sheet prop goes in `bottomSheetProps`
      detents: ['auto'],
    };
    const classNames: SelectContentProps = {
      // @ts-expect-error the dialog's wrapper classes go in `dialogProps`
      classNames: { wrapper: 'justify-start' },
    };

    expect([swipeable, detents, classNames]).toHaveLength(3);
  });

  it('rejects a prop of another presentation inside a group', () => {
    const dialog: MenuContentDialogProps = {
      // @ts-expect-error a placement is not a dialog prop
      placement: 'top',
    };
    const sheet: MenuContentBottomSheetProps = {
      // @ts-expect-error swiping is not a sheet prop
      isSwipeable: false,
    };
    const selectDialog: SelectContentDialogProps = {
      // @ts-expect-error sheet detents are not a dialog prop
      detents: ['auto'],
    };

    expect([dialog, sheet, selectDialog]).toHaveLength(3);
  });
});

/** Never called: only type-checked. */
function controlFromRoot(menu: MenuRootRef, dialog: DialogRootRef) {
  menu.open();
  menu.close();
  menu.toggle();
  const isOpen: boolean = dialog.isOpen();
  // The ref is still the native view
  menu.measure(() => {});
  // @ts-expect-error measurements are not part of the ref
  menu.position;
  return isOpen;
}

describe('popup root ref', () => {
  it('has the popup methods next to the view', () => {
    expect(typeof controlFromRoot).toBe('function');
  });
});
