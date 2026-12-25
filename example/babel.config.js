const path = require('path');
const pkg = require('../package.json');
const reactCompiler = require('../scripts/react-compiler');

module.exports = {
  presets: ['babel-preset-expo'],
  // Run the library as it is published: already compiled.
  overrides: [reactCompiler],
  plugins: [
    // Must run first so Lingui macros are expanded before any other transform.
    '@lingui/babel-plugin-lingui-macro',
    [
      'module-resolver',
      {
        extensions: ['.tsx', '.ts', '.js', '.json'],
        alias: {
          // For development, we want to alias the library to the source
          [pkg.name]: path.join(__dirname, '..', pkg.source),
          '@': path.join(__dirname, '../src'),
        },
      },
    ],
  ],
};
