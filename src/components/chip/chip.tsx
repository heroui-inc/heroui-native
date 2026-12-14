import {
  createContext as createReactContext,
  forwardRef,
  useContext,
  useMemo,
} from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import {
  HeroText,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import { AnimationSettingsProvider } from '../../helpers/internal/contexts';
import {
  useMotionRootDisabled,
  usePressState,
} from '../../helpers/internal/motion';
import type { PressableRef, ViewRef } from '../../helpers/internal/types';
import {
  childrenToString,
  createContext,
  toDataAttributes,
} from '../../helpers/internal/utils';
import * as Render from '../../primitives/render';
import { DISPLAY_NAME } from './chip.constants';
import { chipClassNames, chipStyleSheet } from './chip.styles';
import type {
  ChipBackgroundProps,
  ChipContextValue,
  ChipLabelProps,
  ChipProps,
} from './chip.types';

const [ChipProvider, useChip] = createContext<ChipContextValue>({
  name: 'ChipContext',
});

/** The chip's state as data attributes, shared with its label */
const ChipDataContext = createReactContext(
  toDataAttributes({ pressed: false, disabled: false })
);

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the chip
 * surface (clipped by the root's `overflow: hidden`). With no `children`,
 * the active library theme decides the default content: `glass` renders a
 * `GlassView` blur layer; other themes render nothing. Pass `children` to
 * host arbitrary content (gradients, images) with the container's
 * positioning and clipping applied.
 */
const ChipBackground = forwardRef<ViewRef, ChipBackgroundProps>(
  ({ className, ...props }, ref) => {
    const backgroundClassName = chipClassNames.background({ className });

    return (
      <ThemeBackground
        ref={ref}
        className={backgroundClassName}
        fallbackColor="default"
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const Chip = forwardRef<PressableRef, ChipProps>((props, ref) => {
  const {
    children,
    variant = 'primary',
    size = 'md',
    color = 'accent',
    className,
    style,
    animation,
    background,
    onPressIn,
    onPressOut,
    ...restProps
  } = props;

  const hasDefaultThemeBackground = useHasDefaultThemeBackground();

  const stringifiedChildren = childrenToString(children);

  const isDisabled = restProps.disabled === true;

  const { isPressed, handlePressIn, handlePressOut } = usePressState({
    onPressIn,
    onPressOut,
  });

  const dataAttributes = useMemo(
    () => toDataAttributes({ pressed: isPressed, disabled: isDisabled }),
    [isPressed, isDisabled]
  );

  const rootClassName = chipClassNames.root({
    size,
    variant,
    color,
    className,
  });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  const contextValue = useMemo(
    () => ({
      size,
      variant,
      color,
    }),
    [size, variant, color]
  );

  /**
   * Whether the resolved variant / color combination paints its surface with
   * the default color token (secondary variant, or primary / soft variants
   * with the default color).
   */
  const hasDefaultColorSurface =
    variant === 'secondary' ||
    ((variant === 'primary' || variant === 'soft') && color === 'default');

  /**
   * Background layer rendered behind the chip surface.
   * - `undefined`: theme-aware default for default-colored surfaces when the
   *   active theme registers default background content
   * - custom node: replaces the default layer
   * - `null`: removes the layer
   */
  const backgroundElement =
    background !== undefined ? (
      background
    ) : hasDefaultThemeBackground && hasDefaultColorSurface ? (
      <ChipBackground />
    ) : null;

  const Component = restProps.render ? Render.Pressable : Pressable;

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <ChipProvider value={contextValue}>
        <ChipDataContext.Provider value={dataAttributes}>
          <Component
            ref={ref}
            className={rootClassName}
            style={[chipStyleSheet.root, style] as StyleProp<ViewStyle>}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            {...restProps}
            {...dataAttributes}
          >
            {backgroundElement}
            {stringifiedChildren ? (
              <ChipLabel>{stringifiedChildren}</ChipLabel>
            ) : (
              children
            )}
          </Component>
        </ChipDataContext.Provider>
      </ChipProvider>
    </AnimationSettingsProvider>
  );
});

// --------------------------------------------------

const ChipLabel = forwardRef<ViewRef, ChipLabelProps>((props, ref) => {
  const { children, className, ...restProps } = props;

  const { size, variant, color } = useChip();
  const dataAttributes = useContext(ChipDataContext);

  const labelClassName = chipClassNames.label({
    size,
    variant,
    color,
    className,
  });

  return (
    <HeroText
      ref={ref}
      className={labelClassName}
      {...restProps}
      {...dataAttributes}
    >
      {children}
    </HeroText>
  );
});

// --------------------------------------------------

Chip.displayName = DISPLAY_NAME.CHIP_ROOT;
ChipLabel.displayName = DISPLAY_NAME.CHIP_LABEL_CONTENT;
ChipBackground.displayName = DISPLAY_NAME.CHIP_BACKGROUND;

/**
 * Compound Chip component with sub-components
 *
 * @component Chip - Main container that displays a compact element. Renders with
 * string children as label or accepts compound components for custom layouts.
 * Carries `data-pressed` and `data-disabled`, shared with Chip.Label.
 *
 * @component Chip.Label - Text content of the chip. When string is provided,
 * it renders as Text. Otherwise renders children as-is.
 *
 * @component Chip.Background - Absolute-fill background container behind the
 * chip surface. With no children, the active library theme decides the
 * default content (e.g. a glass blur layer)
 *
 * Props flow from Chip to sub-components via context (size, variant, color).
 * All components use animated views with layout transitions for smooth animations.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/chip
 */
const CompoundChip = Object.assign(Chip, {
  /** Chip label - renders text or custom content */
  Label: ChipLabel,
  /** Chip background - absolute-fill container behind the chip surface */
  Background: ChipBackground,
});

export { useChip };
export default CompoundChip;
