const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const {
  wrapWithReanimatedMetroConfig,
} = require('react-native-reanimated/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');
const libraryRoot = path.resolve(monorepoRoot, 'packages/react-native');
// The library source, and the private state packages it imports from source.
const librarySources = [
  path.join(libraryRoot, 'src'),
  path.join(monorepoRoot, 'packages/signals/src'),
  path.join(monorepoRoot, 'packages/react-store/src'),
].map((source) => source + path.sep);

const config = getDefaultConfig(projectRoot);

// bun's isolated linker keeps every package in `node_modules/.bun` at the
// monorepo root, and the library source lives outside this app, so Metro has
// to watch the whole monorepo.
config.watchFolders = Array.from(
  new Set([...(config.watchFolders ?? []), monorepoRoot])
);

// The library source is aliased in through babel (see babel.config.js), but
// its own node_modules hold separate links to react, react-native, reanimated
// and the other peers. Resolve every package the library imports as if the
// import came from this app, so there is exactly one copy of each. Two copies
// of react or reanimated crash Hermes at startup with
// "Maximum call stack size exceeded (native stack depth)".
const appOrigin = path.join(projectRoot, 'package.json');
const upstreamResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = upstreamResolveRequest ?? context.resolveRequest;

  if (
    librarySources.some((source) =>
      context.originModulePath.startsWith(source)
    ) &&
    isPackageImport(moduleName)
  ) {
    return resolve(
      { ...context, originModulePath: appOrigin },
      moduleName,
      platform
    );
  }

  return resolve(context, moduleName, platform);
};

module.exports = withUniwindConfig(wrapWithReanimatedMetroConfig(config), {
  cssEntryFile: './global.css',
  dtsFile: './src/uniwind.d.ts',
  extraThemes: [
    'lavender-light',
    'lavender-dark',
    'mint-light',
    'mint-dark',
    'sky-light',
    'sky-dark',
  ],
});

/**
 * Whether `moduleName` names a package (`react`, `@scope/pkg/sub`) rather than
 * a relative or absolute path.
 *
 * @param {string} moduleName
 * @returns {boolean}
 */
function isPackageImport(moduleName) {
  return !moduleName.startsWith('.') && !path.isAbsolute(moduleName);
}
