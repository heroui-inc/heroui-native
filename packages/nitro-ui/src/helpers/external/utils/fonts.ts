import type { FontAsset } from 'nitro-ui-renderer';

/**
 * Font families named in CSS (e.g. `--font-medium: 'Inter-Medium'`) mapped to bundled faces.
 *
 * On React Native the family name is resolved by the platform from fonts loaded with
 * `expo-font`. NitroUI needs the imported `.ttf`/`.otf` asset instead, and Uniwind's
 * NitroUI bridge drops `fontFamily`, so HeroText looks the name up here.
 */
const registeredFonts = new Map<string, FontAsset>();

/**
 * Registers bundled font faces under the family names used in your theme CSS.
 *
 * @example
 * import interMedium from './assets/fonts/Inter_500Medium.ttf'
 * registerFonts({ 'Inter-Medium': interMedium })
 */
export function registerFonts(fonts: Record<string, FontAsset>): void {
  for (const [family, asset] of Object.entries(fonts)) {
    registeredFonts.set(family, asset);
  }
}

export function getRegisteredFont(family: unknown): FontAsset | undefined {
  return typeof family === 'string' ? registeredFonts.get(family) : undefined;
}
