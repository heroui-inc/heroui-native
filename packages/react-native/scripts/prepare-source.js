// Bob compiles one source tree. Resolve private workspace packages in the build
// directory only, so JS, declarations and the published source share a graph.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const packages = path.resolve(root, '..');
const output = path.join(root, 'lib/src');
const stores = ['signals', 'react-store'];
const entries = new Map();
for (const name of stores) {
  const pkg = require(path.join(packages, name, 'package.json'));
  for (const [key, file] of Object.entries(pkg.exports)) {
    if (key === './testing') continue;
    const specifier = key === '.' ? pkg.name : `${pkg.name}/${key.slice(2)}`;
    entries.set(specifier, path.join(output, name, file).replace(/\.ts$/, ''));
  }
}

function stage(source, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (['__tests__', '__fixtures__', '__mocks__'].includes(entry.name)) {
      continue;
    }
    if (
      path.join(source, entry.name) ===
      path.join(packages, 'signals/src/testing.ts')
    ) {
      continue;
    }
    const from = path.join(source, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      stage(from, to);
    } else if (/\.[jt]sx?$/.test(entry.name)) {
      const text = fs.readFileSync(from, 'utf8');
      const resolved = text.replace(
        /(['"])(@heroui-native\/(?:signals|react-store)(?:\/[\w-]+)?)\1/g,
        (_, quote, specifier) => {
          const target = entries.get(specifier);
          if (!target) {
            throw new Error(`Unknown store import in ${from}: ${specifier}`);
          }
          const relative = path
            .relative(dest, target)
            .split(path.sep)
            .join('/');
          return `${quote}${relative.startsWith('.') ? '' : './'}${relative}${quote}`;
        }
      );
      fs.writeFileSync(to, resolved);
    } else {
      fs.copyFileSync(from, to);
    }
  }
}

fs.rmSync(output, { recursive: true, force: true });
stage(path.join(root, 'src'), output);
for (const name of stores) {
  stage(path.join(packages, name, 'src'), path.join(output, name, 'src'));
}
