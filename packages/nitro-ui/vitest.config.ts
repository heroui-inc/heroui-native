import { mkdirSync } from 'node:fs';
import path from 'node:path';
import uniwind from 'uniwind/nitro-ui';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const root = import.meta.dirname;
const themeCss = path.join(root, '__tests__/setup/theme.css');
const themeModule = '\0heroui-theme';
const cache = path.join(root, 'node_modules/.cache');

// Uniwind writes its types here and doesn't create the folder itself.
mkdirSync(cache, { recursive: true });

/**
 * Runs the bundler plugin NitroUI apps list in app.json, so `className` resolves to the real theme
 * in tests. Vite has its own CSS pipeline, so the compiled theme is served as a virtual module.
 */
function uniwindForVitest(platform: 'ios' | 'android'): Plugin {
  const plugin = uniwind(
    { root, platform },
    { cssEntryFile: themeCss, dtsFile: path.join(cache, `uniwind-types.${platform}.d.ts`) }
  ) as unknown as Plugin & { load: (this: unknown, id: string) => Promise<unknown> };

  return {
    ...plugin,
    name: 'uniwind-vitest',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (source === 'virtual:heroui-theme') return themeModule;

      return (plugin.resolveId as Function).call(this, source, importer, options);
    },
    load(id) {
      return plugin.load.call(this, id === themeModule ? themeCss : id) as never;
    },
  };
}

/** Every test runs once per platform: the theme and some components differ. */
const project = (platform: 'ios' | 'android') => ({
  plugins: [uniwindForVitest(platform)],
  resolve: { conditions: ['nitro-ui'] },
  ssr: { resolve: { conditions: ['nitro-ui'] } },
  test: {
    name: platform,
    env: { TEST_PLATFORM: platform },
    include: ['__tests__/**/*.test.{ts,tsx}'],
    globals: true,
    setupFiles: [
      './__tests__/setup/views.ts',
      'nitro-ui-testing-library/vitest-setup',
      './__tests__/setup/native.ts',
      './__tests__/setup/theme.ts',
    ],
    server: { deps: { inline: [/nitro-ui/, /uniwind/, /heroui-nitro/] } },
  },
});

export default defineConfig({
  test: { projects: [project('ios'), project('android')] },
});
