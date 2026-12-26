import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { applyPatch, findProjectRoot, isRendererPatched } from '../cli/init';

const shipped = readdirSync(path.join(import.meta.dirname, '../patches')).find((file) =>
  file.startsWith('nitro-ui-renderer@')
)!;
const key = shipped.replace('.patch', '');
const version = key.split('@')[1]!;
const ours = `patches/heroui-nitro/${shipped}`;

let root: string;

const write = (file: string, content: string) => {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  writeFileSync(path.join(root, file), content);
};
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const installRenderer = (installed: string, index = '') => {
  write('node_modules/nitro-ui-renderer/package.json', JSON.stringify({ version: installed }));
  write('node_modules/nitro-ui-renderer/src/index.ts', index);
};

beforeEach(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), 'heroui-init-')));
  write('package.json', '{\n    "name": "app",\n    "dependencies": {}\n}\n');
  installRenderer(version);
});

afterEach(() => rmSync(root, { recursive: true }));

test('copies the patch and lists it, keeping the formatting of package.json', () => {
  expect(applyPatch(root, root)).toEqual({ key, patchPath: ours });
  expect(read('package.json')).toBe(
    `{\n    "name": "app",\n    "dependencies": {},\n    "patchedDependencies": {\n        "${key}": "${ours}"\n    }\n}\n`
  );
  expect(read(ours)).toBe(readFileSync(path.join(import.meta.dirname, '../patches', shipped), 'utf8'));
});

test('running it again updates an outdated copy and changes nothing else', () => {
  applyPatch(root, root);
  const manifest = read('package.json');
  write(ours, 'outdated');
  applyPatch(root, root);

  expect(read(ours)).not.toBe('outdated');
  expect(read('package.json')).toBe(manifest);
});

test('replaces our patch for an earlier NitroUI version and keeps the app’s own patches', () => {
  const old = 'patches/heroui-nitro/nitro-ui-renderer@0.1.0.patch';
  write(old, 'old');
  write(
    'package.json',
    JSON.stringify({ patchedDependencies: { 'nitro-ui-renderer@0.1.0': old, 'other@1.0.0': 'patches/other.patch' } })
  );
  applyPatch(root, root);

  expect(JSON.parse(read('package.json')).patchedDependencies).toEqual({
    'other@1.0.0': 'patches/other.patch',
    [key]: ours,
  });
  expect(existsSync(path.join(root, old))).toBe(false);
});

test.each([key, 'nitro-ui-renderer'])('leaves an app’s own %s patch alone', (name) => {
  write('package.json', JSON.stringify({ patchedDependencies: { [name]: 'patches/mine.patch' } }));
  const manifest = read('package.json');

  expect(() => applyPatch(root, root)).toThrow('already patches nitro-ui-renderer with patches/mine.patch');
  expect(read('package.json')).toBe(manifest);
  expect(existsSync(path.join(root, ours))).toBe(false);
});

test('stops when the renderer is missing or another version', () => {
  installRenderer('0.1.0');
  expect(() => applyPatch(root, root)).toThrow(`supports ${key}, but 0.1.0 is installed`);

  rmSync(path.join(root, 'node_modules'), { recursive: true });
  expect(() => applyPatch(root, root)).toThrow(`bun add --exact ${key}`);
});

test('finds the workspace root for an app in a monorepo', () => {
  write('apps/mobile/package.json', '{}');
  write('other/package.json', '{}');
  const app = path.join(root, 'apps/mobile');
  expect(findProjectRoot(app)).toBe(app);

  for (const workspaces of [['apps/*'], { packages: ['apps/*'] }]) {
    write('package.json', JSON.stringify({ workspaces }));
    expect(findProjectRoot(app)).toBe(root);
    expect(findProjectRoot(path.join(root, 'other'))).toBe(path.join(root, 'other'));
  }

  expect(() => findProjectRoot(path.join(root, 'apps'))).toThrow('No package.json');
});

test('tells a patched renderer from the original', () => {
  installRenderer(version, "export { RootContext } from './contexts/RootContext'");
  expect(isRendererPatched(root)).toBe(false);

  installRenderer(version, "export { RendererContext, type RendererContextValue } from './contexts/RendererContext'");
  expect(isRendererPatched(root)).toBe(true);
});

test('each package imports RendererContext from the file whose build error names the command', () => {
  const packages = ['src', 'modules/sheet/src', 'modules/teleport/src', 'modules/toast/src'];
  const importers = packages.flatMap((folder) =>
    readdirSync(path.join(import.meta.dirname, '..', folder), { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => readFileSync(path.join(import.meta.dirname, '..', folder, file), 'utf8'))
      .flatMap((code) => code.match(/import \{[^}]*\bRendererContext\b[^}]*\} from 'nitro-ui-renderer'.*/g) ?? [])
  );

  expect(importers).toHaveLength(3);
  for (const line of importers) expect(line).toContain('bunx heroui-nitro init');
});
