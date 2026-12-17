import { render } from '@testing-library/react-native';
import { useLayoutEffect } from 'react';
import { useAnimationSettings } from '../../../helpers/internal/contexts';
import { GlobalAnimationSettingsProvider } from '../../../providers/animation-settings';
import { TextField } from '../index';

jest.mock('react-native-reanimated', () => ({
  useReducedMotion: () => false,
  cubicBezier: jest.fn(),
}));

jest.mock('../../../helpers/internal/motion', () => ({
  useMotionRootDisabled:
    require('../../../helpers/internal/motion/use-motion-transition')
      .useMotionRootDisabled,
}));

it('inherits global and parent animation settings and respects a nested disable-all override', async () => {
  const seen = new Map<string, boolean>();
  function Read({ id }: { id: string }) {
    const value = useAnimationSettings();
    useLayoutEffect(() => {
      seen.set(id, value.isAllAnimationsDisabled);
    });
    return null;
  }
  const tree = (disabled: boolean, globalDisabled = false) => (
    <GlobalAnimationSettingsProvider
      animation={globalDisabled ? 'disable-all' : undefined}
    >
      <TextField animation={disabled ? 'disable-all' : undefined}>
        <Read id="outer" />
        <TextField>
          <Read id="child" />
        </TextField>
        <TextField animation="disable-all">
          <Read id="override" />
        </TextField>
      </TextField>
    </GlobalAnimationSettingsProvider>
  );
  const { rerender } = await render(tree(false));
  expect(seen.get('outer')).toBe(false);
  expect(seen.get('child')).toBe(false);
  expect(seen.get('override')).toBe(true);

  await rerender(tree(true));
  expect(seen.get('outer')).toBe(true);
  expect(seen.get('child')).toBe(true);

  await rerender(tree(false, true));
  expect(seen.get('outer')).toBe(true);
  expect(seen.get('child')).toBe(true);

  await rerender(tree(false));
  expect(seen.get('outer')).toBe(false);
  expect(seen.get('child')).toBe(false);
  expect(seen.get('override')).toBe(true);
});
