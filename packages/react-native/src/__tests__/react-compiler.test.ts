/**
 * @jest-environment node
 *
 * The library is published already compiled by React Compiler, and the app's
 * Worklets plugin runs on that output. The compiler moves inline closures out
 * of the hook calls (`t0 = () => {…}; useAnimatedStyle(t0)`), so every worklet
 * has to stay recognizable: a lost one only fails at runtime, on a device.
 */
import { transformSync, type PluginItem } from '@babel/core';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const presets = [require.resolve('@babel/preset-typescript')];
const { plugins: compiler } = require('../../scripts/react-compiler') as {
  plugins: PluginItem[];
};

const transform = (code: string, filename: string, plugins: PluginItem[]) =>
  transformSync(code, {
    filename,
    plugins,
    presets,
    babelrc: false,
    configFile: false,
  })?.code ?? '';

const countWorklets = (code: string, filename: string) =>
  transform(code, filename, [
    require.resolve('react-native-worklets/plugin'),
  ]).match(/\.__workletHash = /g)?.length ?? 0;

const files = readdirSync(path.join(root, 'src'), {
  recursive: true,
  encoding: 'utf8',
})
  .filter((file) => /\.tsx?$/.test(file) && !file.includes('__tests__'))
  .map((file) => path.join(root, 'src', file))
  .filter((file) =>
    /react-native-(reanimated|worklets|gesture-handler)|'worklet'/.test(
      readFileSync(file, 'utf8')
    )
  );

describe('published output', () => {
  it('is compiled', () => {
    const file = path.join(root, 'src/components/slider/slider.tsx');

    expect(transform(readFileSync(file, 'utf8'), file, compiler)).toContain(
      'react/compiler-runtime'
    );
  });

  it('keeps every worklet', () => {
    const count = (compiled: boolean) =>
      Object.fromEntries(
        files.map((file) => {
          const source = readFileSync(file, 'utf8');
          return [
            path.relative(root, file),
            countWorklets(
              compiled ? transform(source, file, compiler) : source,
              file
            ),
          ];
        })
      );
    const written = count(false);

    expect(count(true)).toEqual(written);
    expect(written['src/components/slider/slider.tsx']).toBeGreaterThan(0);
  });
});
