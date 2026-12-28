/**
 * The package must stay importable when `Platform.constants` is missing,
 * as on react-native-web
 * (https://github.com/heroui-inc/heroui-native/issues/552).
 */
type GradientStyleModule =
  typeof import('../helpers/internal/utils/gradient-style');

const loadWithPlatformConstants = (constants: unknown): GradientStyleModule => {
  let loaded: GradientStyleModule | undefined;

  jest.isolateModules(() => {
    const { Platform } = require('react-native');
    jest.spyOn(Platform, 'constants', 'get').mockReturnValue(constants);
    loaded = require('../helpers/internal/utils/gradient-style');
  });

  return loaded!;
};

describe('BACKGROUND_IMAGE_STYLE_KEY', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not throw when Platform.constants is undefined', () => {
    expect(
      loadWithPlatformConstants(undefined).BACKGROUND_IMAGE_STYLE_KEY
    ).toBe('experimental_backgroundImage');
  });

  it('uses backgroundImage on React Native 0.87+', () => {
    expect(
      loadWithPlatformConstants({
        reactNativeVersion: { major: 0, minor: 87, patch: 0 },
      }).BACKGROUND_IMAGE_STYLE_KEY
    ).toBe('backgroundImage');
  });

  it('uses experimental_backgroundImage before React Native 0.87', () => {
    expect(
      loadWithPlatformConstants({
        reactNativeVersion: { major: 0, minor: 86, patch: 0 },
      }).BACKGROUND_IMAGE_STYLE_KEY
    ).toBe('experimental_backgroundImage');
  });
});
