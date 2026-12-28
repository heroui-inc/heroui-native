import { resolveSkeletonAnimation } from '../src/components/skeleton/skeleton.animation';
import { Skeleton, SkeletonGroup, Spinner, Text, type SpinnerProps } from './setup/components';
import { allOfType, device, nativeState, render, screen, themeColor, waitFor } from './setup/render';

const gradients = () => allOfType('View').filter((view) => view.props.style?.background?.type === 'linear-gradient');
const bones = () => allOfType('View').filter((view) => view.props.layout?.height === 16);

describe('Skeleton', () => {
  const Example = ({ isLoading }: { isLoading?: boolean }) => (
    <Skeleton isLoading={isLoading} className="h-4">
      <Text>Loaded</Text>
    </Skeleton>
  );

  test('covers its children until they are loaded', async () => {
    await render(<Example />);
    expect(screen.queryByText('Loaded')).toBeNull();
    expect(bones()).toHaveLength(1);

    await screen.rerender(<Example isLoading={false} />);
    expect(screen.getByText('Loaded')).toBeInTheViewTree();
    expect(bones()).toHaveLength(0);
  });

  test('shimmers by default, in the colors of the theme', async () => {
    await render(<Example />);
    const light = gradients()[0]!.props.style.background.colors;
    await waitFor(() => expect(nativeState(gradients()[0]!).translateX).toBeLessThan(0));

    await device.setColorScheme('dark');

    expect(gradients()[0]!.props.style.background.colors).not.toEqual(light);
  });

  test('pulses between two opacities', async () => {
    await render(
      <Skeleton variant="pulse" className="h-4" animation={{ pulse: { minOpacity: 0.2, maxOpacity: 0.4 } }} />
    );
    expect(gradients()).toHaveLength(0);

    const pulse = bones()[0]!.parent!;
    await waitFor(() => expect(nativeState(pulse).opacity).toBeGreaterThanOrEqual(0.2));
    expect(nativeState(pulse).opacity).toBeLessThanOrEqual(0.4);
  });

  test('stays still with variant="none"', async () => {
    await render(<Skeleton variant="none" className="h-4" />);

    expect(bones()).toHaveLength(1);
    expect(gradients()).toHaveLength(0);
  });
});

describe('resolveSkeletonAnimation', () => {
  test('runs the animation of its variant', () => {
    expect(resolveSkeletonAnimation(undefined, 'shimmer', true)).toMatchObject({
      fadeInDuration: 300,
      shimmer: { duration: 1500 },
      pulse: undefined,
    });
    expect(resolveSkeletonAnimation(undefined, 'pulse', true)).toMatchObject({
      shimmer: undefined,
      pulse: { duration: 1000, minOpacity: 0.5, maxOpacity: 1 },
    });
  });

  test('divides the shimmer duration by its speed', () => {
    const animation = { shimmer: { duration: 1000, speed: 2 } };

    expect(resolveSkeletonAnimation(animation, 'shimmer', true).shimmer?.duration).toBe(500);
  });

  test('turns off the loop, or the fade in too', () => {
    const off = resolveSkeletonAnimation(false, 'shimmer', true);
    expect(off.shimmer).toBeUndefined();
    expect(off.fadeInDuration).toBe(300);

    const allOff = resolveSkeletonAnimation('disable-all', 'shimmer', true);
    expect(allOff).toEqual({ fadeInDuration: undefined, shimmer: undefined, pulse: undefined });
  });

  test('fades in with variant="none" only when asked', () => {
    expect(resolveSkeletonAnimation(undefined, 'none', true).fadeInDuration).toBeUndefined();
    expect(resolveSkeletonAnimation({ entering: { duration: 100 } }, 'none', true).fadeInDuration).toBe(100);
  });

  test('eases the pulse from 0 to 1', () => {
    const { easing } = resolveSkeletonAnimation(undefined, 'pulse', true).pulse!;

    expect(easing(0)).toBe(0);
    expect(easing(0.5)).toBeCloseTo(0.5);
    expect(easing(1)).toBe(1);
    expect(easing(0.1)).toBeLessThan(0.1);
  });
});

describe('SkeletonGroup', () => {
  const Example = ({ isLoading, isSkeletonOnly }: { isLoading: boolean; isSkeletonOnly?: boolean }) => (
    <SkeletonGroup isLoading={isLoading} isSkeletonOnly={isSkeletonOnly} variant="none">
      <Text>Always</Text>
      <SkeletonGroup.Item className="h-4">
        <Text>First</Text>
      </SkeletonGroup.Item>
      <SkeletonGroup.Item className="h-4" variant="shimmer">
        <Text>Second</Text>
      </SkeletonGroup.Item>
    </SkeletonGroup>
  );

  test('loads its items together', async () => {
    await render(<Example isLoading />);
    expect(bones()).toHaveLength(2);
    expect(screen.queryByText('First')).toBeNull();

    await screen.rerender(<Example isLoading={false} />);
    expect(bones()).toHaveLength(0);
    expect(screen.getByText('First')).toBeInTheViewTree();
    expect(screen.getByText('Second')).toBeInTheViewTree();
  });

  test('shares its variant, which an item can override', async () => {
    await render(<Example isLoading />);

    expect(gradients()).toHaveLength(1);
  });

  test('disappears once loaded with isSkeletonOnly', async () => {
    await render(<Example isLoading isSkeletonOnly />);
    expect(screen.getByText('Always')).toBeInTheViewTree();

    await screen.rerender(<Example isLoading={false} isSkeletonOnly />);
    expect(screen.queryByText('Always')).toBeNull();
  });

  test('is required around its items', async () => {
    await expect(render(<SkeletonGroup.Item />)).rejects.toThrow('must be used within a SkeletonGroup');
  });
});

describe('Spinner', () => {
  const icon = () => allOfType('Image')[0]!;

  test('removes its indicator when it stops loading', async () => {
    await render(<Spinner />);
    expect(allOfType('Image')).toHaveLength(1);

    await screen.rerender(<Spinner isLoading={false} />);
    expect(allOfType('Image')).toHaveLength(0);
  });

  test.each([
    ['sm', 16],
    ['md', 24],
    ['lg', 32],
  ] as const)('size %s is %i points', async (size, points) => {
    await render(<Spinner size={size} />);

    expect(icon()).toHaveLayout({ width: points, height: points });
  });

  test.each([
    ['default', 'accent'],
    ['success', 'success'],
    ['warning', 'warning'],
    ['danger', 'danger'],
  ] as const)('color %s is the theme color %s', async (color, name) => {
    await render(<Spinner color={color} />);

    expect(icon()).toHaveStyle({ tintColor: themeColor(name) });
  });

  test('takes any other color as it is', async () => {
    await render(<Spinner color={'#123456' as SpinnerProps['color']} />);

    expect(icon()).toHaveStyle({ tintColor: '#123456' });
  });

  test('takes a custom icon, or its size and color', async () => {
    await render(
      <Spinner>
        <Spinner.Indicator iconProps={{ width: 50, height: 50, color: 'red' }} />
      </Spinner>
    );
    expect(icon()).toHaveLayout({ width: 50, height: 50 });
    expect(icon()).toHaveStyle({ tintColor: 'red' });

    await screen.rerender(
      <Spinner>
        <Spinner.Indicator>
          <Text>Custom</Text>
        </Spinner.Indicator>
      </Spinner>
    );
    expect(screen.getByText('Custom')).toBeInTheViewTree();
    expect(allOfType('Image')).toHaveLength(0);
  });

  test('turns, unless its animation is off', async () => {
    await render(<Spinner />);
    await waitFor(() => expect(nativeState(icon().parent!).rotation).toBeGreaterThan(0));

    await screen.rerender(<Spinner animation="disable-all" />);
    expect(nativeState(icon().parent!).rotation).toBe(0);
  });
});
