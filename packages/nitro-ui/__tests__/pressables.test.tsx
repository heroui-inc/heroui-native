import {
  Button,
  Chip,
  CloseButton,
  LinkButton,
  ListGroup,
  PressableFeedback,
  Text,
  usePress,
  View,
} from './setup/components';
import { allOfType, box, nativeState, pressDown, render, screen, themeColor, userEvent } from './setup/render';

describe('Button', () => {
  test('runs its press handlers', async () => {
    const calls: string[] = [];
    await render(
      <Button
        onPressIn={() => calls.push('in')}
        onPress={() => calls.push('press')}
        onPressOut={() => calls.push('out')}
      >
        Save
      </Button>
    );

    await userEvent.tap(screen.getByText('Save'));

    expect(calls.filter((call) => call === 'press')).toHaveLength(1);
    expect(calls[0]).toBe('in');
    expect(calls).toContain('out');
  });

  test('takes no presses while disabled', async () => {
    const onPress = vi.fn();
    await render(
      <Button isDisabled onPress={onPress}>
        Save
      </Button>
    );

    await expect(userEvent.tap(screen.getByText('Save'))).rejects.toThrow();
    expect(onPress).not.toHaveBeenCalled();
  });

  test('presses the latest handler after an update', async () => {
    const first = vi.fn();
    const second = vi.fn();
    await render(<Button onPress={first}>Save</Button>);
    await screen.rerender(<Button onPress={second}>Save</Button>);

    await userEvent.tap(screen.getByText('Save'));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe('presses', () => {
  test('a cancelled press runs onPressOut but not onPress', async () => {
    const onPress = vi.fn();
    const onPressOut = vi.fn();
    await render(
      <Button onPress={onPress} onPressOut={onPressOut}>
        Save
      </Button>
    );

    const press = await pressDown(screen.getByText('Save'));
    await press.cancel();

    expect(onPressOut).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });

  test('scale the view until the finger lifts', async () => {
    await render(<Button pressScale={0.5}>Save</Button>);

    const press = await pressDown(screen.getByText('Save'));
    expect(nativeState(box('Save')).scale).toBe(0.5);

    await press.lift();
    expect(nativeState(box('Save')).scale).toBe(1);
  });

  test('usePress makes any view pressable', async () => {
    const onPress = vi.fn();
    function Pressable({ isDisabled }: { isDisabled?: boolean }) {
      return (
        <View gestureRecognizers={usePress({ onPress, isDisabled })}>
          <Text>Target</Text>
        </View>
      );
    }
    await render(<Pressable />);
    await userEvent.tap(screen.getByText('Target'));
    expect(onPress).toHaveBeenCalledTimes(1);

    await screen.rerender(<Pressable isDisabled />);
    await expect(userEvent.tap(screen.getByText('Target'))).rejects.toThrow();
  });

  test('report errors from handlers without throwing into native code', async () => {
    const error = new Error('handler');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    await render(
      <Button
        onPress={() => {
          throw error;
        }}
      >
        Save
      </Button>
    );

    await userEvent.tap(screen.getByText('Save'));

    expect(consoleError).toHaveBeenCalledWith(error);
    consoleError.mockRestore();
  });
});

describe('PressableFeedback', () => {
  /** The highlight's tint, or the ripple's circle. */
  const feedback = () => allOfType('View').find((view) => view.props.style?.background === themeColor('foreground'))!;

  test('scales wide views less', async () => {
    const scaleOf = async (width: number) => {
      const { unmount } = await render(
        <PressableFeedback layout={{ width }}>
          <Text>Target</Text>
        </PressableFeedback>
      );
      await pressDown(screen.getByText('Target'));
      const { scale } = nativeState(box('Target'));
      await unmount();

      return scale;
    };

    expect(await scaleOf(300)).toBeCloseTo(0.985);
    expect(await scaleOf(600)).toBeCloseTo(0.9925);
  });

  test('Highlight fades in while pressed', async () => {
    await render(
      <PressableFeedback>
        <PressableFeedback.Highlight />
        <Text>Target</Text>
      </PressableFeedback>
    );
    expect(nativeState(feedback()).opacity).toBe(0);

    const press = await pressDown(screen.getByText('Target'));
    expect(nativeState(feedback()).opacity).toBe(0.1);

    await press.lift();
    expect(nativeState(feedback()).opacity).toBe(0);
  });

  test('Ripple spreads while pressed and fades out', async () => {
    await render(
      <PressableFeedback>
        <PressableFeedback.Ripple />
        <Text>Target</Text>
      </PressableFeedback>
    );
    expect(nativeState(feedback()).opacity).toBe(0);

    const press = await pressDown(screen.getByText('Target'));
    expect(nativeState(feedback())).toMatchObject({ opacity: 0.1, scale: 1 });

    await press.lift();
    expect(nativeState(feedback()).opacity).toBe(0);
  });

  test('Scale scales its own content when the root does not', async () => {
    await render(
      <PressableFeedback animation={false}>
        <PressableFeedback.Scale animation={{ value: 0.5, ignoreScaleCoefficient: true }}>
          <Text>Target</Text>
        </PressableFeedback.Scale>
      </PressableFeedback>
    );

    await pressDown(screen.getByText('Target'));

    expect(nativeState(box('Target')).scale).toBe(0.5);
    expect(nativeState(box('Target').parent!).scale).toBeUndefined();
  });

  test('disable-all turns off every part', async () => {
    await render(
      <PressableFeedback animation="disable-all">
        <PressableFeedback.Highlight />
        <PressableFeedback.Ripple />
        <Text>Target</Text>
      </PressableFeedback>
    );

    await pressDown(screen.getByText('Target'));

    expect(feedback()).toBeUndefined();
    expect(nativeState(box('Target')).scale).toBeUndefined();
  });
});

describe('render', () => {
  test('merges the part into an element: its props, handlers and children', async () => {
    const partPress = vi.fn();
    const elementPress = vi.fn();
    await render(
      <Chip onPress={partPress} render={<Button variant="danger" onPress={elementPress} />}>
        <Text>Remove</Text>
      </Chip>
    );

    await userEvent.tap(screen.getByText('Remove'));

    expect(partPress).toHaveBeenCalledTimes(1);
    expect(elementPress).toHaveBeenCalledTimes(1);
  });

  test('hands a function the props and the state', async () => {
    await render(
      <Button
        isDisabled
        render={({ children }, state) => <View>{state.isDisabled ? <Text>Disabled</Text> : children}</View>}
      >
        Save
      </Button>
    );

    expect(screen.getByText('Disabled')).toBeInTheViewTree();
    expect(screen.queryByText('Save')).toBeNull();
  });
});

test.each([
  ['LinkButton', (onPress: () => void) => <LinkButton onPress={onPress}>Target</LinkButton>],
  [
    'CloseButton',
    (onPress: () => void) => (
      <CloseButton onPress={onPress}>
        <Text>Target</Text>
      </CloseButton>
    ),
  ],
  ['Chip', (onPress: () => void) => <Chip onPress={onPress}>Target</Chip>],
  [
    'PressableFeedback',
    (onPress: () => void) => (
      <PressableFeedback onPress={onPress}>
        <PressableFeedback.Highlight />
        <PressableFeedback.Ripple />
        <Text>Target</Text>
      </PressableFeedback>
    ),
  ],
  [
    'ListGroup.Item',
    (onPress: () => void) => (
      <ListGroup>
        <ListGroup.Item onPress={onPress}>
          <ListGroup.ItemContent>
            <ListGroup.ItemTitle>Target</ListGroup.ItemTitle>
          </ListGroup.ItemContent>
        </ListGroup.Item>
      </ListGroup>
    ),
  ],
])('%s calls onPress once per tap', async (_name, element) => {
  const onPress = vi.fn();
  await render(element(onPress));

  await userEvent.tap(screen.getByText('Target'));

  expect(onPress).toHaveBeenCalledTimes(1);
});
