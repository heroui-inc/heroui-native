const path = require('path');

const libraryRoot = path.resolve(__dirname, '../../packages/react-native');
const pkg = require(path.join(libraryRoot, 'package.json'));

module.exports = {
  presets: ['babel-preset-expo'],
  plugins: [
    // Must run first so Lingui macros are expanded before any other transform.
    '@lingui/babel-plugin-lingui-macro',
    [
      'module-resolver',
      {
        extensions: ['.tsx', '.ts', '.js', '.json'],
        alias: {
          // For development, we want to alias the library to the source
          [pkg.name]: path.join(libraryRoot, pkg.source),
          '@': path.join(libraryRoot, 'src'),
        },
      },
    ],
  ],
};
