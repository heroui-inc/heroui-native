import { act, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { AnimatedCheckIcon } from '../helpers/internal/components/animated-check-icon';
import type { WorkletMotion } from '../helpers/internal/motion';

const mockSet = jest.fn();

jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {
    createAnimatedComponent: () =>
      function AnimatedPath(props: object) {
        const { View } = jest.requireActual('react-native');
        return <View testID="animated" {...props} />;
      },
  },
  useSharedValue: (initial: number) => {
    const { useState: useMockState } = jest.requireActual('react');
    return useMockState({ get: () => initial, set: mockSet })[0];
  },
  useAnimatedProps: (updater: () => object) => updater(),
}));

jest.mock('react-native-svg', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: View,
    Path: (props: object) => <View testID="plain" {...props} />,
  };
});

jest.mock('../helpers/external/hooks', () => ({
  useThemeColor: () => 'black',
}));

jest.mock('../helpers/internal/motion', () => ({
  animateTo: (motion: string, toValue: number) => ({ motion, toValue }),
}));

const motion = {
  draw: 'draw' as unknown as WorkletMotion,
  erase: 'erase' as unknown as WorkletMotion,
};

let select: (isSelected: boolean) => Promise<void>;

function Harness({ initial }: { initial: boolean }) {
  const [isSelected, setIsSelected] = useState(initial);
  select = (next) => act(async () => setIsSelected(next));
  return <AnimatedCheckIcon isSelected={isSelected} motion={motion} />;
}

beforeEach(() => mockSet.mockClear());

describe('AnimatedCheckIcon', () => {
  it.each([
    [false, 18],
    [true, 0],
  ])('mounts as a plain path (selected: %s)', async (initial, offset) => {
    await render(<Harness initial={initial} />);

    expect(screen.queryByTestId('animated')).toBeNull();
    expect(screen.getByTestId('plain').props.strokeDashoffset).toBe(offset);
    expect(mockSet).not.toHaveBeenCalled();
  });

  it('draws from the empty stroke on the first change, then erases', async () => {
    await render(<Harness initial={false} />);

    await select(true);
    expect(screen.queryByTestId('plain')).toBeNull();
    // The first frame still shows what the plain path showed
    expect(
      screen.getByTestId('animated').props.animatedProps.strokeDashoffset
    ).toBe(18);
    expect(mockSet).toHaveBeenLastCalledWith({ motion: 'draw', toValue: 0 });

    await select(false);
    expect(screen.getByTestId('animated')).toBeTruthy();
    expect(mockSet).toHaveBeenLastCalledWith({ motion: 'erase', toValue: 18 });
  });
});
