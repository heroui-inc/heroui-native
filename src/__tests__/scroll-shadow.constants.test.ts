/**
 * The package must stay importable when `Platform.constants` is missing,
 * as on react-native-web
 * (https://github.com/heroui-inc/heroui-native/issues/552).
 */
type ConstantsModule =
  typeof import('../components/scroll-shadow/scroll-shadow.constants');

const loadWithPlatformConstants = (constants: unknown): ConstantsModule => {
  let loaded: ConstantsModule | undefined;

  jest.isolateModules(() => {
    const { Platform } = require('react-native');
    jest.spyOn(Platform, 'constants', 'get').mockReturnValue(constants);
    loaded = require('../components/scroll-shadow/scroll-shadow.constants');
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

  it('uses backgroundImage on web', () => {
    let key: string | undefined;

    jest.isolateModules(() => {
      jest.replaceProperty(require('react-native').Platform, 'OS', 'web');
      key =
        require('../components/scroll-shadow/scroll-shadow.constants').BACKGROUND_IMAGE_STYLE_KEY;
    });

    expect(key).toBe('backgroundImage');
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
