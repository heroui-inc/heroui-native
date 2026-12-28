import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..', '..');

const directory = 'components/search-field';
const SOURCES = [
  'styles/components/search-field.css',
  ...readdirSync(join(root, directory))
    .filter((name) =>
      /^(?:search-field|search-icon)(?:\.[\w-]+)*\.tsx?$/.test(name)
    )
    .map((name) => join(directory, name)),
];

/** Physical-direction styles that do not flip under RTL, by syntax. */
const PHYSICAL = [
  // CSS properties: `left:`, `margin-right:`, `border-left-width:`...
  /(^|[\s;{])(left|right)\s*:/m,
  /\b(margin|padding|border)-(left|right)\b/,
  // React Native style keys
  /\b(marginLeft|marginRight|paddingLeft|paddingRight|borderLeftWidth|borderRightWidth|borderLeftColor|borderRightColor)\b/,
  /['"\s{,](left|right)['"]?\s*:\s*[-\d]/,
  // Tailwind / uniwind classes: `ml-2`, `pr-4`, `left-0`, `rounded-l-lg`...
  /(^|[\s'"`:])-?(ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r)-/,
  /\bdirection\s*:\s*['"]?ltr\b/,
  /\b(?:text-align|textAlign)\s*:\s*['"]?(?:left|right)\b/,
];

describe('SearchField RTL: logical styles only', () => {
  it.each(SOURCES)('%s uses no physical left/right styles', (file) => {
    const source = readFileSync(join(root, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(\.search-field__input\s*\{[^}]*?)text-align: left;/, '$1');
    for (const pattern of PHYSICAL) {
      expect({ file, match: source.match(pattern)?.[0] ?? null }).toEqual({
        file,
        match: null,
      });
    }
  });

  it('catches a physical style if one is introduced', () => {
    // Guards the guard: each pattern must recognise its own syntax.
    const samples = [
      '.x { left: 0; }',
      '.x { margin-right: 4px; }',
      '{ paddingLeft: 8 }',
      "{ 'left': 0 }",
      'className="ml-2"',
      'className="disabled:pr-4"',
      "style={{ direction: 'ltr' }}",
      '.title { text-align: left; }',
      "style={{ textAlign: 'right' }}",
    ];
    for (const sample of samples) {
      expect(PHYSICAL.some((pattern) => pattern.test(sample))).toBe(true);
    }
  });
});

it('pairs native text alignment with the RTL override and uses logical slot edges', () => {
  const css = readFileSync(
    join(root, 'styles/components/search-field.css'),
    'utf8'
  );
  const styles = readFileSync(
    join(root, directory, 'search-field.styles.ts'),
    'utf8'
  );
  expect(css).toMatch(/\.search-field__input\s*\{[^}]*text-align: left;/);
  expect(styles).toContain('rtl:text-right');
  for (const edge of ['start', 'end']) {
    expect(css).toContain('padding-inline-' + edge + ':');
    expect(css).toContain('inset-inline-' + edge + ':');
  }
});
