/**
 * The motion helpers packages built on heroui-native can use. A name added
 * here is public API: keep the bridge's internals (ownership, warnings,
 * channel timing resolution) out.
 */
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { createAnimatedComponent: (Component: unknown) => Component },
  createAnimatedComponent: (Component: unknown) => Component,
  cubicBezier: (...args: number[]) => `cubic-bezier(${args.join(', ')})`,
  linear: (...points: number[]) => `linear(${points.length})`,
}));

jest.mock('uniwind', () => ({
  withUniwind: (Component: unknown) => Component,
}));

describe('public motion API', () => {
  it('exports the motion hooks on heroui-native/hooks', () => {
    const hooks = require('../helpers/external/hooks');

    expect(
      Object.keys(hooks)
        .filter((name) => /Motion|Press/.test(name))
        .sort()
    ).toEqual([
      'useMotionLoop',
      'useMotionPresence',
      'useMotionRootDisabled',
      'useMotionTransition',
      'usePressState',
    ]);
  });

  it('exports the motion helpers on heroui-native/utils', () => {
    const utils = require('../helpers/external/utils');
    const existing = ['cn', 'colorKit', 'tv', 'twMergeConfig'];

    expect(
      Object.keys(utils)
        .filter((name) => !existing.includes(name))
        .sort()
    ).toEqual([
      'BASE_MOTION',
      'EASE_IN_OUT_QUAD',
      'LAYOUT_PROPERTIES',
      'VISUAL_PROPERTIES',
      'animateTo',
      'createMotionComponent',
      'isMotion',
      'layerMotion',
      'mergeMotion',
      'mergeProps',
      'pickMotion',
      'resolvePressableStyle',
      'scaleFadeLayoutAnimation',
      'springToCurve',
      'toDataAttributes',
      'toSpringPhysics',
      'toWorkletEasing',
      'toWorkletMotion',
      'withLayoutMotion',
    ]);
  });
});
