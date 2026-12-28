import { act, render, screen } from '@testing-library/react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { createMotionComponent } from '../helpers/internal/motion/create-motion-component';
import { NO_TRANSITION } from '../helpers/internal/motion/use-motion-transition';

jest.mock('react-native-reanimated', () => {
  const passThrough = (Component: unknown) => Component;
  return {
    __esModule: true,
    default: { createAnimatedComponent: passThrough },
    createAnimatedComponent: passThrough,
    cubicBezier: (...args: number[]) => `cubic-bezier(${args.join(', ')})`,
    linear: (...points: number[]) => `linear(${points.length})`,
  };
});

// className resolution is Uniwind's: here the part gets its props as they are
jest.mock('uniwind', () => ({
  withUniwind: (Component: unknown) => Component,
}));

/** The wrapped component: counts its renders and exposes its props */
let renders = 0;
let lastProps: Record<string, any> = {};

function Probe(props: { children?: ReactNode } & Record<string, any>) {
  renders += 1;
  lastProps = props;
  const { children } = props;
  return (
    <View testID="probe">
      {typeof children === 'function' ? null : children}
    </View>
  );
}

const MotionProbe = createMotionComponent(Probe) as any;

/** Re-renders the part from outside through `update` */
let update: (props: Record<string, unknown>) => Promise<void> = async () => {};

function Harness(initial: Record<string, unknown>) {
  const [props, setProps] = useState(initial);
  update = (next) =>
    act(async () => {
      setProps((current) => ({ ...current, ...next }));
    });
  const { label, ...rest } = props as { label?: string };
  return (
    <MotionProbe {...rest}>
      {label === undefined ? undefined : <Text testID="label">{label}</Text>}
    </MotionProbe>
  );
}

beforeEach(() => {
  renders = 0;
  lastProps = {};
});

describe('createMotionComponent re-renders', () => {
  it('skips the part when only the children elements are new', async () => {
    await render(<Harness className="a" label="one" data-selected={false} />);
    const before = renders;

    await update({ label: 'two' });

    expect(renders).toBe(before);
    expect(screen.getByTestId('label').props.children).toBe('two');
  });

  it('renders the part when a data attribute changes', async () => {
    await render(<Harness className="a" label="one" data-selected={false} />);
    const before = renders;

    await update({ 'data-selected': true });

    expect(renders).toBe(before + 1);
    expect(lastProps['data-selected']).toBe(true);
  });

  it('keeps one stable callback that calls the latest one', async () => {
    const first = jest.fn();
    const second = jest.fn();
    await render(<Harness className="a" onPress={first} />);
    const before = renders;
    const callback = lastProps.onPress;

    await update({ onPress: second });
    expect(renders).toBe(before);
    expect(lastProps.onPress).toBe(callback);

    callback('event');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('event');
  });

  it('treats an inline style with the same values as unchanged', async () => {
    await render(<Harness className="a" style={{ opacity: 0.5 }} />);
    const before = renders;

    await update({ style: { opacity: 0.5 } });
    expect(renders).toBe(before);

    await update({ style: { opacity: 1 } });
    expect(renders).toBe(before + 1);
  });

  it('passes render-function children through', async () => {
    const children = () => 'rendered';
    await render(<MotionProbe className="a">{children}</MotionProbe>);

    expect(lastProps.children).toBe(children);
  });
});

describe('createMotionComponent transition on mount', () => {
  const transition = { transitionProperty: 'opacity', transitionDuration: 150 };
  const motionLayer = { transition };
  const lastStyle = () => StyleSheet.flatten(lastProps.style);

  it('mounts with transitions off, in one render', async () => {
    await render(<Harness className="a" motionLayer={motionLayer} />);

    expect(renders).toBe(1);
    expect(lastStyle()).toMatchObject(NO_TRANSITION);
  });

  it('brings the transition in the render that first changes a value', async () => {
    await render(
      <Harness
        className="a"
        motionLayer={motionLayer}
        style={{ opacity: 0.5 }}
      />
    );

    await update({ style: { opacity: 1 } });

    expect(renders).toBe(2);
    expect(lastStyle()).toMatchObject({ ...transition, opacity: 1 });
  });

  it('mounts with the transition when `style` has pseudo-selector values', async () => {
    await render(
      <Harness
        className="a"
        motionLayer={motionLayer}
        style={{ opacity: { 'default': 1, ':active': 0.5 } }}
      />
    );

    expect(lastStyle()).toMatchObject(transition);
  });
});
