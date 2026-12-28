import { readdirSync, readFileSync } from 'node:fs';
import * as HeroUI from './setup/components';

// Rendered by every toast shown with a string or options, and by `setup/render.tsx`.
const TESTED_THROUGH_OTHERS = ['DefaultToast', 'PortalProvider'];

test('every exported component and hook appears in a test', () => {
  const sources = readdirSync(import.meta.dirname)
    .filter((file) => file.endsWith('.test.tsx'))
    .map((file) => readFileSync(`${import.meta.dirname}/${file}`, 'utf8'))
    .join('\n');
  const names = Object.entries(HeroUI)
    .filter(([name, value]) => /^([A-Z][a-z]|use[A-Z])/.test(name) && typeof value === 'function')
    .map(([name]) => name);
  const untested = names.filter((name) => !new RegExp(`\\b${name}\\b`).test(sources));

  expect(untested.filter((name) => !TESTED_THROUGH_OTHERS.includes(name))).toEqual([]);
});
