/**
 * Contract of the className → Reanimated bridge (`createMotionComponent`).
 *
 * The bridge relies on how `withUniwind` hands styles to a component: it
 * resolves className (with `data-*` variants matched against the props) and
 * passes `[classNameStyle, style]`. That is not a documented Uniwind API, so
 * a Uniwind update could change it and motion would stop without an error.
 * These tests run the real `withUniwind` and Uniwind store; only Reanimated is
 * replaced, by a recorder of the props its animated component receives.
 */
import { act, render, screen } from '@testing-library/react-native';
import {
  createRef,
  forwardRef,
  useState,
  type ComponentType,
  type ReactNode,
  type Ref,
} from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Uniwind } from 'uniwind';
import { createMotionComponent } from '../helpers/internal/motion/create-motion-component';
import type {
  MotionLayer,
  MotionRootAnimation,
} from '../helpers/internal/motion/motion.types';
import { useMotionTransition } from '../helpers/internal/motion/use-motion-transition';
import type { ViewRef } from '../helpers/internal/types';
import * as Render from '../primitives/render';

/** Every set of props Reanimated's animated component received */
const mockReceived: Array<Record<string, any>> = [];

jest.mock('react-native-reanimated', () => {
  const { createElement, forwardRef: mockForwardRef } = require('react');
  const createAnimatedComponent = (Component: ComponentType<any>) =>
    mockForwardRef((props: Record<string, any>, ref: unknown) => {
      mockReceived.push(props);
      return createElement(Component, { ...props, ref });
    });
  return {
    __esModule: true,
    default: { createAnimatedComponent },
    createAnimatedComponent,
    cubicBezier: (...args: number[]) => `cubic-bezier(${args.join(', ')})`,
    linear: (...points: number[]) => `linear(${points.length})`,
  };
});

// --------------------------------------------------
// The stylesheet, in the shape Uniwind's compiler generates
// (`uniwind/src/bundler/css-processor`): entries of value getters, and a
// `matches` function; a `data-[name=true]` variant matches the boolean
// prop or the string "true"

type Matches = (
  rt: unknown,
  context: unknown,
  props: Record<string, any> | undefined
) => boolean;

const always: Matches = () => true;

const dataIsTrue =
  (name: string): Matches =>
  (_rt, _context, props) =>
    props?.[name] === true || props?.[name] === 'true';

function rule(
  className: string,
  entries: Record<string, unknown>,
  matches: Matches,
  index: number
) {
  return {
    [className]: [
      {
        entries: Object.entries(entries).map(([property, value]) => [
          property,
          () => value,
        ]),
        matches,
        hasDataAttributes: matches !== always,
        dependencies: null,
        index,
        className,
        importantProperties: [],
        // A variant is more specific than the plain utility, as in CSS
        complexity: matches === always ? 0 : 1,
        importantComplexity: 0,
      },
    ],
  };
}

const stylesheet = {
  ...rule('border-transparent', { borderColor: 'transparent' }, always, 10),
  ...rule(
    'border-x-red',
    { borderLeftColor: 'red', borderRightColor: 'red' },
    always,
    11
  ),
  ...rule('opacity-50', { opacity: 0.5 }, always, 0),
  ...rule('w-10', { width: 40 }, always, 1),
  ...rule(
    'data-[on=true]:opacity-100',
    { opacity: 1 },
    dataIsTrue('data-on'),
    2
  ),
  ...rule('data-[on=true]:w-20', { width: 80 }, dataIsTrue('data-on'), 3),
  ...rule(
    'data-[on=true]:scale-90',
    { scale: '90%' },
    dataIsTrue('data-on'),
    4
  ),
};

beforeAll(() => {
  // `__reinit` is what the generated stylesheet module calls
  (Uniwind as any).__reinit(
    () => ({ stylesheet, vars: {}, scopedVars: {} }),
    ['light', 'dark']
  );
});

beforeEach(() => {
  mockReceived.length = 0;
});

// --------------------------------------------------
// Harness

const MotionView = createMotionComponent(View);

const FADE = { opacity: { duration: 200 } };

/** A part as components build it: timing from `useMotionTransition` */
const Part = forwardRef<
  ViewRef,
  {
    className: string;
    isOn: boolean;
    animation?: MotionRootAnimation;
    layer?: Omit<MotionLayer, 'transition'>;
    style?: ViewStyle;
  }
>(({ className, isOn, animation, layer, style }, ref) => {
  const transition = useMotionTransition({
    animation,
    defaults: FADE,
    isAllAnimationsDisabled: false,
  });
  return (
    <MotionView
      ref={ref}
      className={className}
      style={style}
      data-on={isOn}
      motionLayer={{ ...layer, transition }}
    />
  );
});

let setOn: (isOn: boolean) => Promise<void> = async () => {};

function Harness(props: Omit<React.ComponentProps<typeof Part>, 'isOn'>) {
  const [isOn, setIsOn] = useState(false);
  setOn = (next) =>
    act(async () => {
      setIsOn(next);
    });
  return <Part {...props} isOn={isOn} />;
}

/** The style Reanimated received last, as one object */
function received(): ViewStyle {
  const last = mockReceived[mockReceived.length - 1];
  return StyleSheet.flatten(last?.style) ?? {};
}

// --------------------------------------------------

describe('createMotionComponent over withUniwind', () => {
  it('hands the className style to Reanimated', async () => {
    await render(<Harness className="opacity-50 w-10" />);

    expect(received()).toMatchObject({ opacity: 0.5, width: 40 });
  });

  it('resolves a data attribute change, with the transition in place', async () => {
    await render(<Harness className="opacity-50 data-[on=true]:opacity-100" />);
    expect(received().opacity).toBe(0.5);

    await setOn(true);

    // Reanimated matches the transition arrays by index
    const style = received() as Record<string, any>;
    const index = style.transitionProperty.indexOf('opacity');
    expect(style.opacity).toBe(1);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(style.transitionDuration[index]).toBe(200);

    await setOn(false);
    expect(received().opacity).toBe(0.5);
  });

  it('turns the transition off with motion off', async () => {
    await render(
      <Harness
        className="opacity-50 data-[on=true]:opacity-100"
        animation={false}
      />
    );
    await setOn(true);

    expect(received()).toMatchObject({
      opacity: 1,
      transitionProperty: 'none',
    });
  });

  it('stacks base, className, resolved values and the app style', async () => {
    await render(
      <Harness
        className="opacity-50"
        layer={{
          base: { opacity: 0.1, height: 5, borderRadius: 3 },
          resolve: () => ({ style: { width: 12, height: 6 } }),
        }}
        style={{ height: 7 }}
      />
    );

    expect(received()).toMatchObject({
      // className over base
      opacity: 0.5,
      // base where nothing overrides it
      borderRadius: 3,
      // the part's resolved value
      width: 12,
      // the app's style over everything
      height: 7,
    });
  });

  it('gives resolve the style for the current data attributes', async () => {
    await render(
      <Harness
        className="w-10 data-[on=true]:w-20"
        layer={{ resolve: (current) => ({ style: { height: current.width } }) }}
      />
    );
    expect(received().height).toBe(40);

    await setOn(true);

    expect(received()).toMatchObject({ width: 80, height: 80 });
  });

  it('runs the owned transform before the className transform', async () => {
    await render(
      <Harness
        className="data-[on=true]:scale-90"
        layer={{ resolve: () => ({ transform: [{ translateX: 10 }] }) }}
      />
    );
    await setOn(true);

    expect(received().transform).toEqual([{ translateX: 10 }, { scale: 0.9 }]);
  });

  it('passes the ref to the native view', async () => {
    const ref = createRef<ViewRef>();
    await render(<Part ref={ref} className="opacity-50" isOn={false} />);

    expect(ref.current).not.toBeNull();
  });
});

describe('createMotionComponent over a host with `render`', () => {
  /** Records the props the rendered element receives */
  const renderedProps: Array<Record<string, unknown>> = [];
  function Target({ ref, ...props }: Record<string, unknown>) {
    renderedProps.push(props);
    return <View ref={ref as Ref<ViewRef>}>{props.children as ReactNode}</View>;
  }

  const RenderHost = forwardRef<ViewRef, { render?: unknown }>((props, ref) => (
    <Render.View ref={ref} {...(props as object)} />
  ));
  const RenderPart = createMotionComponent(RenderHost) as ComponentType<any>;

  beforeEach(() => {
    renderedProps.length = 0;
  });

  it('gives the rendered element the part props and children', async () => {
    const onLayout = jest.fn();

    await render(
      <RenderPart
        render={<Target />}
        data-on={true}
        onLayout={onLayout}
        nativeID="part"
      >
        <Text>content</Text>
      </RenderPart>
    );

    const props = renderedProps[renderedProps.length - 1]!;
    expect(props['data-on']).toBe(true);
    expect(props.nativeID).toBe('part');
    expect(typeof props.onLayout).toBe('function');
    expect(screen.getByText('content')).toBeTruthy();
  });

  it('renders again when the render function changes', async () => {
    const view = await render(
      <RenderPart render={(props: object) => <Target {...props} label="a" />} />
    );
    expect(renderedProps[renderedProps.length - 1]!.label).toBe('a');

    await view.rerender(
      <RenderPart render={(props: object) => <Target {...props} label="b" />} />
    );
    expect(renderedProps[renderedProps.length - 1]!.label).toBe('b');
  });
});

describe('timings for properties the part never sets', () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    warn.mockRestore();
  });

  const timingWarnings = () =>
    warn.mock.calls.filter(([message]) =>
      String(message).includes('has no effect on this part')
    );

  it('warns when animation times a property with no value', async () => {
    await render(
      <Harness
        className="opacity-50 w-10"
        animation={{ borderColor: { duration: 200 } }}
      />
    );

    expect(timingWarnings()).toHaveLength(1);
    expect(timingWarnings()[0]?.[0]).toContain('animation.borderColor');
  });

  it('accepts a longhand of the property (border-x-* for borderColor)', async () => {
    await render(
      <Harness
        className="border-x-red"
        animation={{ borderColor: { duration: 200 } }}
      />
    );

    expect(timingWarnings()).toHaveLength(0);
  });

  it('stays quiet for transform and opacity, which start from the identity', async () => {
    await render(
      <Harness
        className="w-10"
        animation={{ transform: { duration: 200 }, opacity: { duration: 200 } }}
      />
    );

    expect(timingWarnings()).toHaveLength(0);
  });

  it('stays quiet for a value className sets, and for false', async () => {
    await render(
      <Harness
        className="border-transparent w-10"
        animation={{ borderColor: { duration: 200 }, opacity: false }}
      />
    );

    expect(timingWarnings()).toHaveLength(0);
  });

  it('counts values the part sets itself and values it resolves', async () => {
    await render(
      <Harness
        className="opacity-50 data-[on=true]:w-20"
        animation={{
          backgroundColor: { duration: 200 },
          height: { duration: 200 },
        }}
        layer={{
          base: { backgroundColor: 'white' },
          resolve: () => ({ style: { height: 10 } }),
        }}
      />
    );

    expect(timingWarnings()).toHaveLength(0);
  });
});
