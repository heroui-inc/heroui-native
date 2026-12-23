import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..', '..');

const SOURCES = [
  'styles/components/select.css',
  ...['components/select', 'primitives/select'].flatMap((directory) =>
    readdirSync(join(root, directory))
      .filter((name) => /^select(?:\.[\w-]+)*\.tsx?$/.test(name))
      .map((name) => join(directory, name))
  ),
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

describe('Select RTL: logical styles only', () => {
  it.each(SOURCES)('%s uses no physical left/right styles', (file) => {
    // The full-width wrapper and safe-area insets use both physical edges.
    // React Native resolves the documented text alignment against direction.
    const source = readFileSync(join(root, file), 'utf8')
      .replace('right: 0,\n    bottom: 0,\n    left: 0,', '')
      .replace('left: 12,\n  right: 12,', '')
      .replace(
        'left: DEFAULT_INSETS.left + safeAreaInsets.left,\n      right: DEFAULT_INSETS.right + safeAreaInsets.right,',
        ''
      )
      .replaceAll(
        '/* RN Text resolves left/right against layout direction, so this means "start" */\n    text-align: left;',
        ''
      );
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
