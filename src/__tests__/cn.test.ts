/**
 * `cn` / `tv` must work with both supported majors of `tailwind-variants`.
 * v4 throws when a non-empty `twMergeConfig` reaches its default entry
 * (https://github.com/heroui-inc/heroui-native/issues/554).
 */
type CnModule = typeof import('../helpers/external/utils/cn');

const VERSIONS = [
  ['v3', 'tailwind-variants'],
  ['v4', 'tailwind-variants-v4'],
] as const;

type LoadedModules = CnModule & {
  defaultConfig: { twMergeConfig?: Record<string, unknown> };
};

const loadCn = (tailwindVariantsModule: string): LoadedModules => {
  let loaded: LoadedModules | undefined;

  jest.isolateModules(() => {
    jest.doMock('tailwind-variants', () =>
      jest.requireActual(tailwindVariantsModule)
    );
    const { defaultConfig } = require('tailwind-variants');
    loaded = { ...require('../helpers/external/utils/cn'), defaultConfig };
  });

  return loaded!;
};

describe.each(VERSIONS)('tailwind-variants %s', (_, moduleName) => {
  let cnModule: LoadedModules;

  beforeEach(() => {
    cnModule = loadCn(moduleName);
  });

  afterEach(() => {
    jest.dontMock('tailwind-variants');
  });

  it('creates and calls recipes without throwing', () => {
    const { tv } = cnModule;
    const button = tv({
      base: 'px-2 opacity-disabled',
      variants: { size: { sm: 'px-1', lg: 'px-4' } },
    });

    expect(button()).toBe('px-2 opacity-disabled');
    expect(button({ size: 'lg' })).toBe('opacity-disabled px-4');
  });

  it('merges the custom opacity and border class groups', () => {
    const { tv } = cnModule;
    const field = tv({ base: 'opacity-50 border-2' });

    expect(field({ className: 'opacity-disabled border-field-width' })).toBe(
      'opacity-disabled border-field-width'
    );
  });

  it('merges slots with the custom class groups', () => {
    const { tv } = cnModule;
    const card = tv({ slots: { root: 'opacity-50', label: 'border-2' } });
    const { root, label } = card();

    expect(root({ className: 'opacity-disabled' })).toBe('opacity-disabled');
    expect(label({ className: 'border-field-width' })).toBe(
      'border-field-width'
    );
  });

  it('only joins classes when twMerge is disabled', () => {
    const { tv } = cnModule;
    const box = tv({ base: 'px-2' }, { twMerge: false });

    expect(box({ className: 'px-4' })).toBe('px-2 px-4');
  });

  it('cn merges the custom class groups', () => {
    const { cn } = cnModule;

    expect(cn('opacity-50', 'opacity-disabled')).toBe('opacity-disabled');
    expect(cn('border-2', 'border-field-width')).toBe('border-field-width');
    expect(cn('px-2', false, undefined, 'px-4')).toBe('px-4');
  });

  it('does not change the global tailwind-variants config', () => {
    const { defaultConfig, tv } = cnModule;
    tv({ base: 'opacity-disabled' })();

    expect(defaultConfig.twMergeConfig ?? {}).toEqual({});
  });
});
