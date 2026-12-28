/**
 * Writes the four npm packages, ready for `npm publish <folder>`, to `<output>/<package name>`:
 *
 *   bun run pack:nitro-ui <output>
 *
 * `npm publish` in the source folders would miss the theme, which is shared with heroui-native and
 * lives outside this package. Here it is copied to `src/styles`.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const REPOSITORY = path.join(ROOT, '../..');
const SHARED_THEME = '../react-native/src/styles';
/** In publish order: heroui-nitro needs the others. */
const PACKAGES = ['modules/teleport', 'modules/sheet', 'modules/toast', '.'];

interface PackageJson {
  name: string;
  version: string;
  private?: boolean;
  scripts?: unknown;
  devDependencies?: unknown;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as PackageJson;

function pack(folder: string, output: string, version: string) {
  const source = path.join(ROOT, folder);
  const { name } = readJson(path.join(source, 'package.json'));
  const target = path.join(output, name);
  mkdirSync(target);

  const [tarball] = JSON.parse(
    execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', output], {
      cwd: source,
      encoding: 'utf8',
    })
  ) as [{ filename: string }];
  const file = path.join(output, tarball.filename);
  execFileSync('tar', ['-xzf', file, '-C', target, '--strip-components', '1']);
  rmSync(file);

  cpSync(path.join(REPOSITORY, 'LICENSE'), path.join(target, 'LICENSE'));

  if (folder === '.') {
    addTheme(target);
  } else if (!existsSync(path.join(target, 'nitrogen/generated/hybrid-classes.json'))) {
    throw new Error(`${name} has no generated bindings. Run \`bun run nitro-ui postinstall\` first.`);
  }

  const { scripts, devDependencies, ...manifest } = readJson(path.join(target, 'package.json'));
  checkManifest(manifest, version);
  writeFileSync(path.join(target, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  console.log(`${name}@${version}  ${target}`);
}

function addTheme(target: string) {
  cpSync(path.join(ROOT, SHARED_THEME), path.join(target, 'src/styles'), { recursive: true });

  const file = path.join(target, 'styles.css');
  const styles = readFileSync(file, 'utf8').replace(`${SHARED_THEME}/`, './src/styles/');
  if (/@(import|source) ['"]\.\.\//.test(styles)) throw new Error('styles.css imports a file outside the package.');

  writeFileSync(file, styles);
}

/** The packages are released together, so they share a version and ask for exactly that one. */
function checkManifest(manifest: PackageJson, version: string) {
  if (manifest.private) throw new Error(`${manifest.name} is private.`);
  if (manifest.version !== version)
    throw new Error(`${manifest.name} is ${manifest.version}, but heroui-nitro is ${version}.`);

  for (const [name, range] of Object.entries({ ...manifest.dependencies, ...manifest.peerDependencies })) {
    if (/^(file|workspace|link):/.test(range)) throw new Error(`${manifest.name} depends on a local ${name}.`);
    if (name.startsWith('heroui-nitro') && range !== version) {
      throw new Error(`${manifest.name} needs ${name}@${range}, but this release is ${version}.`);
    }
  }
}

const argument = process.argv[2];
if (argument === undefined) throw new Error('Usage: bun run pack:nitro-ui <output>');

const output = path.resolve(argument);
if (existsSync(output)) throw new Error(`${output} already exists.`);
mkdirSync(output, { recursive: true });

const { version } = readJson(path.join(ROOT, 'package.json'));
for (const folder of PACKAGES) pack(folder, output, version);
