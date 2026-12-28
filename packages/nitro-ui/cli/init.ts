import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const RENDERER = 'nitro-ui-renderer';
const SHIPPED_PATCHES = path.join(import.meta.dirname, '../patches');

/**
 * Our own folder in the app, so `init` can tell its patch from one the app made. `bun patch --commit`
 * writes to `patches/`, so changes the app adds on top of ours stop counting as ours too.
 */
const APP_PATCHES = 'patches/heroui-nitro';

/** A problem the user can fix. The CLI prints its message without a stack trace. */
export class InitError extends Error {}

interface PackageJson {
  version?: string;
  workspaces?: string[] | { packages?: string[] };
  patchedDependencies?: Record<string, string>;
}

const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as PackageJson;

/** The app's folder, or the root of the workspace it is in: Bun reads `patchedDependencies` only there. */
export function findProjectRoot(cwd: string): string {
  if (!existsSync(path.join(cwd, 'package.json'))) {
    throw new InitError(`No package.json in ${cwd}. Run this from your app's folder.`);
  }

  let root = cwd;

  for (let folder = path.dirname(cwd); folder !== path.dirname(folder); folder = path.dirname(folder)) {
    const file = path.join(folder, 'package.json');
    if (!existsSync(file)) continue;

    const { workspaces } = readJson(file);
    const patterns = Array.isArray(workspaces) ? workspaces : (workspaces?.packages ?? []);
    const members = globSync(patterns, { cwd: folder }).map((member) => path.resolve(folder, member));

    if (members.includes(cwd)) root = folder;
  }

  return root;
}

/** The installed renderer, found the way the app's own imports find it. */
function findRenderer(cwd: string): string | undefined {
  for (let folder = cwd; ; folder = path.dirname(folder)) {
    const renderer = path.join(folder, 'node_modules', RENDERER);
    if (existsSync(path.join(renderer, 'package.json'))) return renderer;
    if (folder === path.dirname(folder)) return undefined;
  }
}

/** Whether the installed renderer has what our components import from it. */
export function isRendererPatched(cwd: string): boolean {
  const renderer = findRenderer(cwd);

  return (
    renderer !== undefined &&
    /export \{[^}]*\bRendererContext\b/.test(readFileSync(path.join(renderer, 'src/index.ts'), 'utf8'))
  );
}

/** Copies our patch into the project and lists it in the root `package.json`. Installs nothing. */
export function applyPatch(cwd: string, root: string): { key: string; patchPath: string } {
  const fileName = readdirSync(SHIPPED_PATCHES).find((file) => file.startsWith(`${RENDERER}@`))!;
  const key = path.basename(fileName, '.patch');
  const supported = key.slice(RENDERER.length + 1);
  const renderer = findRenderer(cwd);

  if (renderer === undefined) {
    throw new InitError(`${RENDERER} is not installed. Run \`bun add --exact ${key}\`, then run this again.`);
  }

  const installed = readJson(path.join(renderer, 'package.json')).version;

  if (installed !== supported) {
    throw new InitError(
      `This version of heroui-nitro supports ${key}, but ${installed} is installed. Install ${supported} of every nitro-ui-* package, then run this again.`
    );
  }

  const manifest = path.join(root, 'package.json');
  const source = readFileSync(manifest, 'utf8');
  const packageJson = JSON.parse(source) as PackageJson;
  const patched = packageJson.patchedDependencies ?? {};
  const patchPath = `${APP_PATCHES}/${fileName}`;
  const current = patched[key] ?? patched[RENDERER];

  if (current !== undefined && current !== patchPath) {
    throw new InitError(
      `This project already patches ${RENDERER} with ${current}, and Bun applies one patch per package. Merge these changes into it by hand:\n${path.join(SHIPPED_PATCHES, fileName)}`
    );
  }

  // Patches we added for an earlier NitroUI version.
  for (const [name, file] of Object.entries(patched)) {
    if (name === key || !file.startsWith(`${APP_PATCHES}/`)) continue;

    delete patched[name];
    rmSync(path.join(root, file), { force: true });
  }

  mkdirSync(path.join(root, APP_PATCHES), { recursive: true });
  writeFileSync(path.join(root, patchPath), readFileSync(path.join(SHIPPED_PATCHES, fileName)));

  packageJson.patchedDependencies = { ...patched, [key]: patchPath };
  const indent = /^([ \t]+)"/m.exec(source)?.[1] ?? '  ';
  writeFileSync(manifest, JSON.stringify(packageJson, null, indent) + (source.endsWith('\n') ? '\n' : ''));

  return { key, patchPath };
}
