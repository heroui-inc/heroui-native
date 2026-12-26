import { spawnSync } from 'node:child_process';
import { applyPatch, findProjectRoot, InitError, isRendererPatched } from './init';

const USAGE = `heroui-nitro init

Adds HeroUI's nitro-ui-renderer patch to this app and runs \`bun install\`.
Run it again after you update heroui-nitro or NitroUI.`;

function init() {
  const root = findProjectRoot(process.cwd());
  const { key, patchPath } = applyPatch(process.cwd(), root);
  console.log(`Added ${patchPath} for ${key} to ${root}/package.json.\n`);

  const install = spawnSync(process.execPath, ['install'], { cwd: root, stdio: 'inherit' });

  if (install.status !== 0) {
    throw new InitError(
      '`bun install` failed, so the patch is not applied yet. Fix the error above, then run it again.'
    );
  }

  if (!isRendererPatched(process.cwd())) {
    throw new InitError(
      'nitro-ui-renderer is still not patched after `bun install`. Delete node_modules, then run `bun install` again.'
    );
  }

  console.log(
    '\nnitro-ui-renderer is patched. Rebuild the app: the patch changes native code, so a reload is not enough.'
  );
  console.log('Commit the patch, package.json and bun.lock.');
}

const [command, ...rest] = process.argv.slice(2);

try {
  if (command === 'init' && rest.length === 0) {
    init();
  } else {
    console.log(USAGE);
    if (command !== undefined && command !== '--help' && command !== '-h') process.exitCode = 1;
  }
} catch (error) {
  if (!(error instanceof InitError)) throw error;

  console.error(error.message);
  process.exitCode = 1;
}
