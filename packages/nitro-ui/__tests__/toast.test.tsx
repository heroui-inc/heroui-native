import {
  Text,
  Toast,
  ToastProvider,
  useToast,
  type ToastProviderProps,
  type ToasterContextValue,
} from './setup/components';
import { latestNativeView } from './setup/native';
import { act, box, device, render, screen, themeColor, userEvent } from './setup/render';

let toast: ToasterContextValue['toast'];

function Status() {
  const context = useToast();
  toast = context.toast;

  return <Text>{context.isToastVisible ? 'visible' : 'hidden'}</Text>;
}

const renderProvider = (props?: Omit<ToastProviderProps, 'children'>) =>
  render(
    <ToastProvider {...props}>
      <Status />
    </ToastProvider>
  );

test('shows a string and hides it by id', async () => {
  await renderProvider();
  expect(screen.getByText('hidden')).toBeInTheViewTree();

  let id = '';
  await act(() => {
    id = toast.show('Saved');
  });
  expect(screen.getByText('Saved')).toBeInTheViewTree();
  expect(screen.getByText('visible')).toBeInTheViewTree();

  await act(() => toast.hide(id));
  expect(screen.queryByText('Saved')).toBeNull();
  expect(screen.getByText('hidden')).toBeInTheViewTree();
});

test('hides the newest toast, then all of them', async () => {
  await renderProvider();
  await act(() => {
    ['First', 'Second', 'Third'].forEach((label) => toast.show(label));
  });

  await act(() => toast.hide());
  expect(screen.queryByText('Third')).toBeNull();
  expect(screen.getByText('Second')).toBeInTheViewTree();

  await act(() => toast.hide('all'));
  expect(screen.queryByText('First')).toBeNull();
  expect(screen.queryByText('Second')).toBeNull();
});

test('shows a toast with the same id once and runs its callbacks', async () => {
  const onShow = vi.fn();
  const onHide = vi.fn();
  await renderProvider();

  await act(() => {
    toast.show({ id: 'sync', label: 'Syncing', description: 'One moment', onShow, onHide });
    toast.show({ id: 'sync', label: 'Syncing', onShow, onHide });
  });
  expect(screen.getAllByText('Syncing')).toHaveLength(1);
  expect(screen.getByText('One moment')).toBeInTheViewTree();

  await act(() => toast.hide('sync'));
  expect(onShow).toHaveBeenCalledTimes(1);
  expect(onHide).toHaveBeenCalledTimes(1);
});

test('hands its action the toast helpers', async () => {
  await renderProvider();
  await act(() => {
    toast.show({ label: 'Deleted', actionLabel: 'Undo', onActionPress: ({ hide }) => hide('all') });
  });

  await userEvent.tap(screen.getByText('Undo'));

  expect(screen.queryByText('Deleted')).toBeNull();
});

test('renders a custom component that closes itself', async () => {
  await renderProvider();
  await act(() => {
    toast.show({
      component: (props) => (
        <Toast {...props}>
          <Toast.Title>Custom</Toast.Title>
          <Toast.Close>
            <Text>Dismiss</Text>
          </Toast.Close>
        </Toast>
      ),
    });
  });
  expect(screen.getByText('Custom')).toBeInTheViewTree();

  await userEvent.tap(screen.getByText('Dismiss'));

  expect(screen.queryByText('Custom')).toBeNull();
});

describe('Toast', () => {
  test.each([
    ['default', 'foreground', 'default'],
    ['accent', 'accent-soft-foreground', 'accent'],
    ['success', 'success-soft-foreground', 'success'],
    ['warning', 'warning-soft-foreground', 'warning'],
    ['danger', 'danger-soft-foreground', 'danger'],
  ] as const)('variant %s colors its title and action', async (variant, title, action) => {
    await render(
      <Toast
        id="1"
        variant={variant}
        background={
          <Toast.Background>
            <Text>Background</Text>
          </Toast.Background>
        }
      >
        <Toast.Title>Title</Toast.Title>
        <Toast.Description>Description</Toast.Description>
        <Toast.Action>Action</Toast.Action>
      </Toast>
    );

    expect(screen.getByText('Title')).toHaveProp('color', themeColor(title));
    expect(screen.getByText('Description')).toHaveProp('color', themeColor('muted'));
    expect(box('Action')).toHaveStyle({ background: themeColor(action) });
    expect(box('Title').children[0]).toBe(box('Background'));
  });

  test('sets up its native view from its props and the provider', async () => {
    await renderProvider({ defaultProps: { placement: 'bottom', isSwipeable: false } });
    await act(() => void toast.show('Saved'));
    expect(latestNativeView('ToastItemView')).toMatchObject({
      placement: 'bottom',
      isSwipeable: false,
      isAnimated: true,
      hasShadow: true,
    });

    await act(() => void toast.show({ label: 'Top', placement: 'top', animation: false }));
    expect(latestNativeView('ToastItemView')).toMatchObject({
      placement: 'top',
      isSwipeable: false,
      isAnimated: false,
    });
  });

  test('has no shadow in dark mode', async () => {
    await device.setColorScheme('dark');
    await renderProvider();
    await act(() => void toast.show('Saved'));

    expect(latestNativeView('ToastItemView')).toMatchObject({ hasShadow: false });
  });
});

test('ToastProvider keeps toasts in the safe area, with room for each platform', async () => {
  await renderProvider({ insets: { left: 30 } });

  const room = process.env.TEST_PLATFORM === 'ios' ? { top: 62, bottom: 40 } : { top: 74, bottom: 46 };
  expect(latestNativeView('ToastStackView')!.insets).toEqual({ ...room, left: 30, right: 12 });
});

test('ToastProvider limits the toasts', async () => {
  await renderProvider({ maxToasts: 2, maxVisibleToasts: 1 });

  expect(latestNativeView('ToastStackView')).toMatchObject({ maxToasts: 2, maxVisibleToasts: 1 });
});
