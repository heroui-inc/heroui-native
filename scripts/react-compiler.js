/**
 * Babel override that runs React Compiler on the code we publish, and on
 * nothing else.
 *
 * Apps skip `node_modules` when they run the compiler, so a library published
 * uncompiled stays uncompiled in every app. This override is shared by the
 * build (Bob), the unit tests (Jest) and the example app (Metro), so all three
 * run the code that users get.
 */
const path = require('node:path');

const publishedSources = [
  'src',
  'packages/signals/src',
  'packages/react-store/src',
  // Where `prepare-source.js` stages the three above for Bob.
  'lib/src',
].map((source) => path.resolve(__dirname, '..', source) + path.sep);

module.exports = {
  // A function, not a path pattern: Metro also loads the config without a
  // filename (for its cache key), and Babel rejects patterns there.
  test: (filename) =>
    filename !== undefined &&
    publishedSources.some((source) => filename.startsWith(source)) &&
    !filename.includes('__tests__'),
  plugins: [
    [
      require.resolve('babel-plugin-react-compiler'),
      {
        // `react/compiler-runtime` ships with React 19, our lowest version.
        target: '19',
        // A function the compiler can't handle is published as written.
        panicThreshold: 'none',
      },
    ],
  ],
};
