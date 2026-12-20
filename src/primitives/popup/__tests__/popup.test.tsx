import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, useEffect, type ReactNode, type Ref } from 'react';
import { BackHandler, Text } from 'react-native';
import { renderModes } from 'test-utils';
import { PortalHost } from '../../portal';
import {
  Close,
  Content,
  Layer,
  Portal,
  registerPopupExit,
  Root,
  Trigger,
  usePopupStore,
} from '../popup';
import { getPopupLayerCount } from '../popup.layers';
import type { PopupRootProps, PopupRootRef, PopupStore } from '../popup.types';

/**
 * What the styled content does: it tells the popup how long its exit runs
 * and that it is placed, and it shows the phase.
 */
function ContentProbe({
  exitDuration = 0,
  children,
}: {
  exitDuration?: number;
  children?: ReactNode;
}) {
  const store = usePopupStore();
  useEffect(
    () => registerPopupExit(store, exitDuration),
    [store, exitDuration]
  );
  useEffect(() => {
    store.markPlaced();
  });
  return (
    <Content testID="content">
      <Text>content</Text>
      {children}
    </Content>
  );
}

/** Hands the popup's store to the test, open or not */
function StoreProbe({ onStore }: { onStore?: (store: PopupStore) => void }) {
  const store = usePopupStore();
  onStore?.(store);
  return null;
}

function Popup({
  exitDuration,
  onStore,
  nested,
  ...props
}: PopupRootProps & {
  ref?: Ref<PopupRootRef>;
  exitDuration?: number;
  onStore?: (store: PopupStore) => void;
  nested?: ReactNode;
}) {
  return (
    <Root presentation="dialog" {...props}>
      <StoreProbe onStore={onStore} />
      <Trigger testID="trigger">
        <Text>open</Text>
      </Trigger>
      <Portal>
        <Layer testID="layer">
          <ContentProbe exitDuration={exitDuration}>
            <Close testID="close">
              <Text>close</Text>
            </Close>
            {nested}
          </ContentProbe>
        </Layer>
      </Portal>
    </Root>
  );
}

function App({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <PortalHost />
    </>
  );
}

/**
 * The pressable fill of a layer. It sits beside modal content, which hides
 * it from screen readers on iOS (they have the escape gesture), so the
 * query includes hidden elements.
 */
function queryOutside() {
  return screen.queryByLabelText('Dismiss', { includeHiddenElements: true });
}

function pressOutside() {
  return fireEvent.press(queryOutside()!);
}

afterEach(() => {
  jest.useRealTimers();
});

describe.each(renderModes)('Popup primitive (%s)', (_mode, renderWith) => {
  it('mounts its content while it is open only', async () => {
    await renderWith(
      <App>
        <Popup />
      </App>
    );
    expect(screen.queryByTestId('content')).toBeNull();

    await fireEvent.press(screen.getByTestId('trigger'));
    expect(screen.getByTestId('content')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('close'));
    expect(screen.queryByTestId('content')).toBeNull();
  });

  it('reports the open state on its trigger', async () => {
    await renderWith(
      <App>
        <Popup />
      </App>
    );
    const trigger = screen.getByTestId('trigger');
    expect(trigger.props.accessibilityState).toMatchObject({ expanded: false });

    await fireEvent.press(trigger);
    expect(
      screen.getByTestId('trigger').props.accessibilityState
    ).toMatchObject({ expanded: true });
  });

  it('keeps the content mounted for the exit, then unmounts it', async () => {
    jest.useFakeTimers();
    let store: PopupStore | undefined;
    await renderWith(
      <App>
        <Popup isDefaultOpen exitDuration={150} onStore={(s) => (store = s)} />
      </App>
    );
    expect(store?.phase.get()).toBe('open');

    await act(async () => store?.close());
    expect(store?.phase.get()).toBe('closing');
    expect(screen.getByTestId('content')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(150);
    });
    expect(store?.phase.get()).toBe('closed');
    expect(screen.queryByTestId('content')).toBeNull();
  });

  it('goes back to open when it is reopened during the exit', async () => {
    jest.useFakeTimers();
    let store: PopupStore | undefined;
    await renderWith(
      <App>
        <Popup isDefaultOpen exitDuration={150} onStore={(s) => (store = s)} />
      </App>
    );

    await act(async () => store?.close());
    await act(async () => {
      jest.advanceTimersByTime(100);
    });
    await act(async () => store?.open());
    expect(store?.phase.get()).toBe('open');

    // The exit that was running no longer unmounts the content
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    expect(store?.phase.get()).toBe('open');
    expect(screen.getByTestId('content')).toBeTruthy();
  });

  it('takes no touches on its layer while it closes', async () => {
    jest.useFakeTimers();
    let store: PopupStore | undefined;
    await renderWith(
      <App>
        <Popup isDefaultOpen exitDuration={150} onStore={(s) => (store = s)} />
      </App>
    );
    expect(screen.getByTestId('layer').props.pointerEvents).toBe('box-none');

    await act(async () => store?.close());
    expect(screen.getByTestId('layer').props.pointerEvents).toBe('none');
  });

  it('closes on an outside press, unless it is not dismissable', async () => {
    const view = await renderWith(
      <App>
        <Popup isDefaultOpen />
      </App>
    );
    await pressOutside();
    expect(screen.queryByTestId('content')).toBeNull();

    await view.rerender(
      <App>
        <Popup isOpen isDismissable={false} />
      </App>
    );
    expect(screen.getByTestId('content')).toBeTruthy();
    expect(queryOutside()).toBeNull();
  });

  it('asks a controlled parent and follows its answer', async () => {
    const onOpenChange = jest.fn();
    const view = await renderWith(
      <App>
        <Popup isOpen onOpenChange={onOpenChange} />
      </App>
    );
    await pressOutside();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    // Not accepted yet: still open
    expect(screen.getByTestId('content')).toBeTruthy();

    await view.rerender(
      <App>
        <Popup isOpen={false} onOpenChange={onOpenChange} />
      </App>
    );
    expect(screen.queryByTestId('content')).toBeNull();
  });

  it('closes on the Android back button, the last opened first', async () => {
    type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
    const handlers: BackListener[] = [];
    const spy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_event, handler) => {
        handlers.push(handler);
        return {
          remove: () => {
            const index = handlers.indexOf(handler);
            if (index !== -1) handlers.splice(index, 1);
          },
        };
      });
    const pressBack = () =>
      (handlers[handlers.length - 1] as (() => unknown) | undefined)?.();

    let outer: PopupStore | undefined;
    let inner: PopupStore | undefined;
    await renderWith(
      <App>
        <Popup
          isDefaultOpen
          onStore={(s) => (outer = s)}
          nested={<Popup isDefaultOpen onStore={(s) => (inner = s)} />}
        />
      </App>
    );
    expect(getPopupLayerCount()).toBe(2);

    await act(async () => {
      expect(pressBack()).toBe(true);
    });
    expect(inner?.isOpen.get()).toBe(false);
    expect(outer?.isOpen.get()).toBe(true);

    await act(async () => {
      pressBack();
    });
    expect(outer?.isOpen.get()).toBe(false);
    expect(getPopupLayerCount()).toBe(0);
    // No popup left: the press is not theirs
    expect(handlers).toHaveLength(0);

    spy.mockRestore();
  });

  it('tells a popup that another one is open on top of it', async () => {
    let outer: PopupStore | undefined;
    let inner: PopupStore | undefined;
    await renderWith(
      <App>
        <Popup
          isDefaultOpen
          onStore={(s) => (outer = s)}
          nested={<Popup onStore={(s) => (inner = s)} />}
        />
      </App>
    );
    expect(inner?.parent).toBe(outer);
    expect(outer?.nestedDepth.get()).toBe(0);

    await act(async () => inner?.open());
    expect(outer?.nestedDepth.get()).toBe(1);

    await act(async () => inner?.close());
    expect(outer?.nestedDepth.get()).toBe(0);
  });

  it('closes a nested popup with the one it was opened from', async () => {
    let outer: PopupStore | undefined;
    let inner: PopupStore | undefined;
    await renderWith(
      <App>
        <Popup
          isDefaultOpen
          exitDuration={150}
          onStore={(s) => (outer = s)}
          nested={<Popup isDefaultOpen onStore={(s) => (inner = s)} />}
        />
      </App>
    );
    expect(inner?.isOpen.get()).toBe(true);

    await act(async () => outer?.close());
    expect(inner?.isOpen.get()).toBe(false);
    expect(outer?.nestedDepth.get()).toBe(0);
  });

  it('leaves no layer behind when it unmounts open', async () => {
    const view = await renderWith(
      <App>
        <Popup isDefaultOpen />
      </App>
    );
    expect(getPopupLayerCount()).toBe(1);

    await view.unmount();
    expect(getPopupLayerCount()).toBe(0);
  });
});

describe.each(renderModes)('Popup root ref (%s)', (_mode, renderWith) => {
  it('opens, closes and toggles the popup', async () => {
    const ref = createRef<PopupRootRef>();
    await renderWith(
      <App>
        <Popup ref={ref} />
      </App>
    );
    expect(ref.current?.isOpen()).toBe(false);

    await act(async () => ref.current?.open());
    expect(ref.current?.isOpen()).toBe(true);
    expect(screen.getByTestId('content')).toBeTruthy();

    await act(async () => ref.current?.toggle());
    expect(ref.current?.isOpen()).toBe(false);
    expect(screen.queryByTestId('content')).toBeNull();

    await act(async () => ref.current?.toggle());
    await act(async () => ref.current?.close());
    expect(ref.current?.isOpen()).toBe(false);
  });

  it('stays the native view', async () => {
    const ref = createRef<PopupRootRef>();
    await renderWith(
      <App>
        <Popup ref={ref} />
      </App>
    );
    expect(typeof ref.current?.measure).toBe('function');
  });

  it('asks a controlled parent and reports what it accepted', async () => {
    const ref = createRef<PopupRootRef>();
    const onOpenChange = jest.fn();
    const view = await renderWith(
      <App>
        <Popup ref={ref} isOpen={false} onOpenChange={onOpenChange} />
      </App>
    );

    await act(async () => ref.current?.open());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    // Not accepted yet
    expect(ref.current?.isOpen()).toBe(false);

    await view.rerender(
      <App>
        <Popup ref={ref} isOpen onOpenChange={onOpenChange} />
      </App>
    );
    expect(ref.current?.isOpen()).toBe(true);
  });
});

describe('Popup outside press in a stack', () => {
  it('goes back to the card that was pressed, or closes the whole stack', async () => {
    let menu: PopupStore | undefined;
    let card: PopupStore | undefined;
    await render(
      <App>
        <Popup
          isDefaultOpen
          onStore={(s) => (menu = s)}
          nested={
            <Popup
              isDefaultOpen
              outsideClosesRoot
              onStore={(s) => (card = s)}
            />
          }
        />
      </App>
    );
    await act(async () => {
      menu?.contentRect.set({ x: 100, y: 100, width: 200, height: 300 });
    });

    // On the menu card behind: only the card on top closes
    await act(async () => card?.dismiss('outside', { x: 150, y: 350 }));
    expect(card?.isOpen.get()).toBe(false);
    expect(menu?.isOpen.get()).toBe(true);

    // Beside every card: the menu closes too
    await act(async () => card?.open());
    await act(async () => card?.dismiss('outside', { x: 10, y: 10 }));
    expect(card?.isOpen.get()).toBe(false);
    expect(menu?.isOpen.get()).toBe(false);
  });

  it('keeps a stack open on a press beside it when its first popup is not dismissable', async () => {
    let menu: PopupStore | undefined;
    let card: PopupStore | undefined;
    await render(
      <App>
        <Popup
          isDefaultOpen
          isDismissable={false}
          onStore={(s) => (menu = s)}
          nested={
            <Popup
              isDefaultOpen
              outsideClosesRoot
              onStore={(s) => (card = s)}
            />
          }
        />
      </App>
    );
    await act(async () => {
      menu?.contentRect.set({ x: 100, y: 100, width: 200, height: 300 });
    });

    await act(async () => card?.dismiss('outside', { x: 10, y: 10 }));
    expect(menu?.isOpen.get()).toBe(true);
    expect(card?.isOpen.get()).toBe(true);

    // A press on the card behind still goes back to it
    await act(async () => card?.dismiss('outside', { x: 150, y: 350 }));
    expect(card?.isOpen.get()).toBe(false);
    expect(menu?.isOpen.get()).toBe(true);
  });
});
