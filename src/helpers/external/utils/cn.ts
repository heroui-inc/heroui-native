import { extendTailwindMerge } from 'tailwind-merge';
import {
  cx,
  tv as tvBase,
  type CnOptions,
  type TV,
  type TWMergeConfig,
} from 'tailwind-variants';

/**
 * Shared `tailwind-merge` configuration for HeroUI Native.
 *
 * @see https://www.tailwind-variants.org/docs/config
 */
export const twMergeConfig: TWMergeConfig = {
  classGroups: {
    'opacity': [{ opacity: ['disabled'] }],
    'border-w': [{ border: ['field-width'] }],
  },
};

/**
 * `tailwind-merge` instance extended with {@link twMergeConfig}.
 *
 * Injected into every `tv` recipe as a merge function instead of being
 * registered on the global `defaultConfig` of `tailwind-variants`:
 * - `tailwind-variants` v4 rejects a non-empty `twMergeConfig` on its default
 *   entry, but accepts a merge function through `twMerge`.
 * - It no longer leaks HeroUI's class groups into the app's own `tv` calls.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: twMergeConfig.classGroups,
  },
});

/**
 * Merges class names with `tailwind-merge`, honoring {@link twMergeConfig}.
 *
 * @param args - Class values to merge.
 * @returns The merged, de-conflicted class string.
 */
export function cn(...args: CnOptions) {
  const merged = cx(args);

  if (!merged) {
    return merged;
  }

  return twMerge(merged);
}

type RecipeConfig = NonNullable<Parameters<TV>[1]>;

/**
 * Recipe config with the v3-only `twMergeConfig` field. v4 dropped it from
 * its types, so it is declared here to compile against both majors.
 */
type LegacyRecipeConfig = RecipeConfig & { twMergeConfig?: TWMergeConfig };

/**
 * Builds the per-recipe config that works with `tailwind-variants` v3 and v4.
 *
 * - v4 calls the `twMerge` function and never reads `twMergeConfig`.
 * - v3 treats any truthy `twMerge` as "merge" and reads `twMergeConfig`.
 */
const getRecipeConfig = (config: Parameters<TV>[1]): RecipeConfig => {
  if (config?.twMerge === false) {
    return config;
  }

  const legacyConfig = config as LegacyRecipeConfig | undefined;
  const recipeConfig: LegacyRecipeConfig = {
    ...config,
    // v3 types `twMerge` as boolean; v4 also accepts a merge function.
    twMerge: twMerge as unknown as boolean,
    twMergeConfig: {
      ...legacyConfig?.twMergeConfig,
      classGroups: {
        ...legacyConfig?.twMergeConfig?.classGroups,
        ...twMergeConfig.classGroups,
      },
    },
  };

  return recipeConfig;
};

/**
 * HeroUI Native `tv` with {@link twMergeConfig} applied to every recipe.
 *
 * Compatible with `tailwind-variants` v3 and v4.
 *
 * @see https://www.tailwind-variants.org/docs/config#advanced-custom-tv-wrapper
 */
export const tv: TV = (options, config) =>
  tvBase(options, getRecipeConfig(config));
