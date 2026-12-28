import { View, processColor } from 'nitro-ui-renderer';
import { Platform } from 'nitro-ui-core';
import { BlurView } from 'heroui-nitro-sheet';
import { useCSSVariable, useUniwind } from 'uniwind';
import { DEFAULT_FALLBACK_COLOR, DEFAULT_INTENSITY, DISPLAY_NAME, GLASS_THEME_VALUE } from './glass-view.constants';
import { glassViewClassNames } from './glass-view.styles';
import type { GlassViewProps } from './glass-view.types';

/** Returns `true` when the active library theme (the `--theme` CSS variable) is `glass`. */
export function useIsGlassTheme() {
  return useCSSVariable('--theme') === GLASS_THEME_VALUE;
}

/** Alpha-composites `color` over an opaque `background`, giving an opaque 0xRRGGBBAA color. */
function flattenOver(color: string | number, background: string | number | undefined) {
  const top = processColor(color) >>> 0;
  if (background === undefined) return top;
  const bottom = processColor(background) >>> 0;
  const alpha = (top & 0xff) / 255;
  const channel = (shift: number) =>
    Math.round(((top >>> shift) & 0xff) * alpha + ((bottom >>> shift) & 0xff) * (1 - alpha));
  return ((channel(24) << 24) | (channel(16) << 16) | (channel(8) << 8) | 0xff) >>> 0;
}

/** A resolved CSS variable as a color, or undefined when it isn't set. */
function asColor(value: unknown) {
  return typeof value === 'string' || typeof value === 'number' ? value : undefined;
}

// --------------------------------------------------

function GlassView(props: GlassViewProps) {
  const {
    intensity = DEFAULT_INTENSITY,
    tint,
    fallbackColor = DEFAULT_FALLBACK_COLOR,
    forceFallbackColor = false,
    className,
    style,
    children,
    ...rest
  } = props;

  const { theme } = useUniwind();
  const tokenColor = asColor(useCSSVariable(`--color-${fallbackColor}`));
  const backgroundColor = asColor(useCSSVariable('--color-background'));

  const rootClassName = glassViewClassNames.root({ className });

  if (Platform.OS === 'ios' && !forceFallbackColor) {
    return (
      <View className={rootClassName} style={style} {...rest}>
        {/* NitroUI's BlurView hosts no children: it fills the root, and they draw above it. */}
        <BlurView
          layout={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
          blurStyle={tint ?? (theme.endsWith('dark') ? 'dark' : 'light')}
          intensity={intensity / 100}
        />
        {children}
      </View>
    );
  }

  return (
    <View
      className={rootClassName}
      style={{ background: tokenColor === undefined ? undefined : flattenOver(tokenColor, backgroundColor), ...style }}
      {...rest}
    >
      {children}
    </View>
  );
}

// --------------------------------------------------

GlassView.displayName = DISPLAY_NAME.ROOT;

/**
 * GlassView component
 *
 * @component GlassView - Absolute-fill frosted-glass layer. On iOS it is a native blur (`intensity`
 * and `tint`). On Android, where there is no reliable backdrop blur, it is a plain view painted with
 * the `fallbackColor` token flattened over `--background`. `forceFallbackColor` paints the fallback
 * on iOS too. Parents clip it with their own radius and overflow.
 */
export default GlassView;
