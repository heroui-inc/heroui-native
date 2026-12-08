import { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet } from 'react-native';
import { useResolveClassNames } from 'uniwind';

interface UseContentLayoutStyleParams {
  rootClassName?: string;
  style?: StyleProp<ViewStyle>;
}

interface ContentLayoutStyle {
  /** Style of the content view that wraps the toast children */
  contentStyle: ViewStyle;
  /** Style that removes from the root what the content view took over */
  rootResetStyle: ViewStyle | undefined;
  /**
   * Whether the root lays out its children in a row, where the content
   * view gets its height from the cross axis (`alignSelf`) instead of the
   * main axis (`flexGrow`)
   */
  isRowLayout: boolean;
}

/**
 * Flex container properties the content view copies from the toast root
 */
const CONTAINER_STYLE_KEYS = [
  'flexDirection',
  'flexWrap',
  'alignItems',
  'alignContent',
  'justifyContent',
  'gap',
  'rowGap',
  'columnGap',
] as const satisfies readonly (keyof ViewStyle)[];

/**
 * Padding properties the content view takes over from the toast root
 */
const PADDING_STYLE_KEYS = [
  'padding',
  'paddingHorizontal',
  'paddingVertical',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'paddingStart',
  'paddingEnd',
  'paddingBlock',
  'paddingBlockStart',
  'paddingBlockEnd',
  'paddingInline',
  'paddingInlineStart',
  'paddingInlineEnd',
] as const satisfies readonly (keyof ViewStyle)[];

/**
 * Layout of the content view that wraps the toast children.
 *
 * The children are wrapped so they can fade without the toast surface
 * (background color, border, shadow, `Toast.Background`) fading with them.
 * The wrapper must not change the layout a consumer sets on the toast root
 * through `className` or `style`, so it:
 * - fills the root on both axes,
 * - takes over the root's padding, so absolutely positioned children still
 *   resolve against the root's edges,
 * - lays out the children with the root's flex container properties
 *   (`flex-row`, `gap-*`, `items-*`, `justify-*`).
 *
 * In a column root the wrapper never shrinks: a toast stacked behind a
 * shorter front toast keeps its content at its natural height and the root
 * clips it.
 */
export function useContentLayoutStyle({
  rootClassName,
  style,
}: UseContentLayoutStyleParams): ContentLayoutStyle {
  const resolvedRootClassName = useResolveClassNames(rootClassName ?? '');

  return useMemo(() => {
    const rootStyle: ViewStyle = {
      ...(resolvedRootClassName as ViewStyle | undefined),
      ...(style ? StyleSheet.flatten(style) : undefined),
    };

    const isRowLayout = rootStyle.flexDirection?.startsWith('row') ?? false;

    const contentStyle: Record<string, unknown> = {
      alignSelf: 'stretch',
      flexGrow: 1,
      // A row root sizes the wrapper on its main axis: let it shrink to the
      // available width so text wraps
      flexShrink: isRowLayout ? 1 : 0,
    };

    for (const key of CONTAINER_STYLE_KEYS) {
      if (rootStyle[key] !== undefined) contentStyle[key] = rootStyle[key];
    }

    let rootResetStyle: Record<string, unknown> | undefined;

    for (const key of PADDING_STYLE_KEYS) {
      if (rootStyle[key] !== undefined) {
        contentStyle[key] = rootStyle[key];
        rootResetStyle ??= {};
        rootResetStyle[key] = 0;
      }
    }

    return {
      contentStyle: contentStyle as ViewStyle,
      rootResetStyle: rootResetStyle as ViewStyle | undefined,
      isRowLayout,
    };
  }, [resolvedRootClassName, style]);
}
