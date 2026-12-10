/**
 * Accordion in right-to-left layouts.
 *
 * The Accordion has no direction-dependent code: its trigger row (title,
 * indicator) and content flip with the layout direction because every
 * style is logical (start/end) or symmetric. The test renderer does no
 * layout, so replaying behaviour tests under RTL would prove nothing;
 * instead this guards the property that makes RTL work: no physical
 * left/right in the Accordion's styles. The rendered result is checked on
 * a device in both soft RTL (provider `isRTL`) and app-wide RTL.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

const root = join(__dirname, '..', '..', '..');

const SOURCES = [
  'styles/components/accordion.css',
  'components/accordion/accordion.styles.ts',
  'components/accordion/accordion.tsx',
  'components/accordion/accordion.animation.ts',
  'primitives/accordion/accordion.tsx',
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
  /(^|[\s'"`])-?(ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r)-/,
];

describe('Accordion RTL: logical styles only', () => {
  it.each(SOURCES)('%s uses no physical left/right styles', (file) => {
    const source = readFileSync(join(root, file), 'utf8');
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
    ];
    for (const sample of samples) {
      expect(PHYSICAL.some((pattern) => pattern.test(sample))).toBe(true);
    }
  });
});
