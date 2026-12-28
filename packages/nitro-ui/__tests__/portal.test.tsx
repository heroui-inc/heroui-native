import {
  BottomSheet,
  BottomSheetProvider,
  Portal,
  PortalHost,
  Surface,
  Text,
  useBottomSheet,
  usePortal,
  usePortalBackHandler,
  useSurface,
} from './setup/components';
import { latestNativeView } from './setup/native';
import { act, render, screen } from './setup/render';

describe('Portal', () => {
  function Variant() {
    return <Text>{`variant: ${useSurface()?.variant}`}</Text>;
  }

  test('renders in place without a host name', async () => {
    await render(
      <Surface>
        <Portal>
          <Text>Content</Text>
        </Portal>
      </Surface>
    );

    expect(screen.root).toContainElement(screen.getByText('Content'));
  });

  test('shows the full-window layer only while it has content, keeping its context', async () => {
    const Example = ({ isShown }: { isShown: boolean }) => (
      <Surface variant="tertiary">
        {isShown && (
          <Portal hostName="root">
            <Variant />
          </Portal>
        )}
      </Surface>
    );
    await render(<Example isShown={false} />);
    expect(latestNativeView('OverlayView')!.isVisible).toBe(false);

    await screen.rerender(<Example isShown />);
    expect(screen.getByText('variant: tertiary')).toBeInTheViewTree();
    expect(latestNativeView('OverlayView')!.isVisible).toBe(true);

    await screen.rerender(<Example isShown={false} />);
    expect(latestNativeView('OverlayView')!.isVisible).toBe(false);
  });

  test('waits for its host, and usePortal removes it by name', async () => {
    let portal: ReturnType<typeof usePortal>;
    function Controls() {
      portal = usePortal('sidebar');

      return null;
    }
    const Example = ({ hasHost }: { hasHost: boolean }) => (
      <>
        <Controls />
        <Portal hostName="sidebar" name="filters">
          <Text>Filters</Text>
        </Portal>
        {hasHost && <PortalHost name="sidebar" layout={{ width: 200, height: 300 }} />}
      </>
    );
    await render(<Example hasHost={false} />);
    expect(portal!.isHostAvailable).toBe(false);
    expect(screen.queryByText('Filters')).toBeNull();

    await screen.rerender(<Example hasHost />);
    expect(portal!.isHostAvailable).toBe(true);
    expect(screen.getByText('Filters')).toBeInTheViewTree();

    await act(() => portal.removePortal('filters'));
    expect(screen.queryByText('Filters')).toBeNull();
  });
});

test('usePortalBackHandler asks the newest handler first, until one takes the press', async () => {
  const calls: string[] = [];
  function Layer({ name, isHandled }: { name: string; isHandled: boolean }) {
    usePortalBackHandler(() => {
      calls.push(name);

      return isHandled;
    });

    return null;
  }
  await render(
    <>
      <Layer name="oldest" isHandled />
      <Layer name="middle" isHandled />
      <Layer name="newest" isHandled={false} />
    </>
  );

  expect(latestNativeView('OverlayView')!.onBackPress()).toBe(true);
  expect(calls).toEqual(['newest', 'middle']);
});

describe('useBottomSheet', () => {
  let sheets: ReturnType<typeof useBottomSheet>;
  function Controls() {
    sheets = useBottomSheet();

    return null;
  }

  test('presents and dismisses a sheet by its name', async () => {
    await render(
      <BottomSheetProvider>
        <Controls />
        <BottomSheet name="share">
          <Text>Share</Text>
        </BottomSheet>
      </BottomSheetProvider>
    );
    const sheet = latestNativeView('BottomSheetView')!;

    await act(() => sheets.present('share'));
    expect(sheet.isPresented).toBe(true);

    await act(() => sheets.dismiss('share'));
    expect(sheet.isPresented).toBe(false);

    await act(() => sheets.present('share'));
    await act(() => sheets.dismissAll());
    expect(sheet.isPresented).toBe(false);
  });

  test('rejects an unknown name', async () => {
    await render(<Controls />);

    await expect(sheets.present('missing')).rejects.toThrow('no sheet named "missing"');
  });
});
