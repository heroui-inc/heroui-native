import type { BoxShadow } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';

export type ThemeShadow = 'surface' | 'overlay' | 'field';

/**
 * Parses a theme shadow as Uniwind compiles it ("0 1 2 0 #00000066, 0 0 1 0 #ffffff33 inset")
 * into NitroUI's `boxShadow` list.
 */
function parseShadow(value: string): BoxShadow[] {
  return value.split(',').map((layer) => {
    const parts = layer.trim().split(/\s+/);

    const inset = parts.includes('inset');
    const color = parts.find((part) => Number.isNaN(Number(part)) && part !== 'inset') ?? 'transparent';
    const [offsetX = 0, offsetY = 0, blurRadius = 0, spreadDistance = 0] = parts
      .filter((part) => !Number.isNaN(Number(part)))
      .map(Number);

    return { offsetX, offsetY, blurRadius, spreadDistance, color, inset };
  });
}

/**
 * The theme's `--surface-shadow`, `--overlay-shadow` or `--field-shadow` as a NitroUI `boxShadow`.
 * Uniwind's NitroUI bridge drops `box-shadow` from classes, so components apply it natively.
 */
export function useThemeShadow(name: ThemeShadow): BoxShadow[] | undefined {
  const value = useCSSVariable(`--${name}-shadow`);

  if (typeof value !== 'string' || value === 'none') return undefined;

  return parseShadow(value);
}
