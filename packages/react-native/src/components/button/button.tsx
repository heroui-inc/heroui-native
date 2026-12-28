import { forwardRef, useMemo } from 'react';
import {
  HeroText,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import { useAnimationSettings } from '../../helpers/internal/contexts';
import {
  createMotionComponent,
  useMotionTransition,
  type MotionLayer,
} from '../../helpers/internal/motion';
import type {
  ElementSlots,
  PressableRef,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import {
  childrenToString,
  createContext,
  toDataAttributes,
} from '../../helpers/internal/utils';
import { PressableFeedback, usePressableFeedback } from '../pressable-feedback';
import { DISPLAY_NAME, LABEL_MOTION } from './button.constants';
import { buttonClassNames } from './button.styles';
import type {
  ButtonBackgroundProps,
  ButtonContextValue,
  ButtonHighlightAnimation,
  ButtonLabelProps,
  ButtonRippleAnimation,
  ButtonRootProps,
} from './button.types';

const [ButtonProvider, useButton] = createContext<ButtonContextValue>({
  name: 'ButtonContext',
});

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the secondary /
 * tertiary variant's button surface. With no `children`, the active library
 * theme decides the default content: `glass` renders a `GlassView` blur
 * layer; other themes render nothing. Pass `children` to host arbitrary
 * content (gradients, images) with the container's positioning and clipping
 * applied.
 */
const ButtonBackground = forwardRef<ViewRef, ButtonBackgroundProps>(
  ({ className, ...props }, ref) => {
    const { size } = useButton();

    const backgroundClassName = buttonClassNames.background({
      size,
      className,
    });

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

/**
 * Splits the button's `animation` into its own motion and its overlay's:
 * `highlight` / `ripple` time the overlay, the rest times the button.
 * `false` stops only the button's own motion; `'disable-all'` reaches the
 * overlay through the root.
 */
function splitAnimation(animation: ButtonRootProps['animation']) {
  if (animation === undefined || typeof animation !== 'object') {
    return { root: animation, highlight: undefined, ripple: undefined };
  }
  const { highlight, ripple, ...root } = animation as typeof animation & {
    highlight?: ButtonHighlightAnimation;
    ripple?: ButtonRippleAnimation;
  };
  return { root, highlight, ripple };
}

const ButtonRoot = forwardRef<PressableRef, ButtonRootProps>((props, ref) => {
  const {
    children,
    variant = 'primary',
    feedbackVariant = 'scale-highlight',
    animation,
    classNames,
    size = 'md',
    isIconOnly = false,
    isDisabled = false,
    className,
    background,
    accessibilityRole = 'button',
    ...restProps
  } = props;

  const hasDefaultThemeBackground = useHasDefaultThemeBackground();

  const rootClassName = buttonClassNames.root({
    variant,
    size,
    isIconOnly,
    feedbackVariant,
    className,
  });

  // Memoized so an unchanged `animation` keeps the memoized parts still
  const splitAnimations = useMemo(() => splitAnimation(animation), [animation]);

  const slots = classNames as ElementSlots<'highlight' | 'ripple'> | undefined;

  const stringifiedChildren = childrenToString(children);

  const content = stringifiedChildren ? (
    <ButtonLabel>{stringifiedChildren}</ButtonLabel>
  ) : (
    children
  );

  const contextValue = useMemo(
    () => ({
      size,
      variant,
      isDisabled,
    }),
    [size, variant, isDisabled]
  );

  /**
   * Background layer rendered behind the button surface.
   * - `undefined`: theme-aware default for the secondary / tertiary variants
   *   when the active theme registers default background content
   * - custom node: replaces the default layer
   * - `null`: removes the layer
   */
  const backgroundElement =
    background !== undefined ? (
      background
    ) : hasDefaultThemeBackground &&
      (variant === 'secondary' || variant === 'tertiary') ? (
      <ButtonBackground />
    ) : null;

  /** The overlay of the feedback variant, over the background and under the content */
  const feedbackElement =
    feedbackVariant === 'scale-highlight' ? (
      <ButtonHighlight
        className={slots?.highlight}
        animation={splitAnimations.highlight}
      />
    ) : feedbackVariant === 'scale-ripple' ? (
      <ButtonRipple
        className={slots?.ripple}
        animation={splitAnimations.ripple}
      />
    ) : null;

  return (
    <ButtonProvider value={contextValue}>
      <PressableFeedback
        ref={ref}
        isDisabled={isDisabled}
        className={rootClassName}
        accessibilityRole={accessibilityRole}
        accessibilityState={{ disabled: isDisabled }}
        animation={splitAnimations.root}
        {...restProps}
      >
        {backgroundElement}
        {feedbackElement}
        {content}
      </PressableFeedback>
    </ButtonProvider>
  );
});

// --------------------------------------------------

/**
 * The overlay that fades in while the button is pressed, in the variant's
 * color (`feedbackVariant="scale-highlight"`).
 */
function ButtonHighlight({
  className,
  animation,
}: {
  className?: ElementSlots<'highlight'>['highlight'];
  animation?: ButtonHighlightAnimation;
}) {
  const { variant } = useButton();
  const hasThemeBackground = useHasDefaultThemeBackground();

  const highlightClassName = buttonClassNames.feedback({
    variant,
    hasThemeBackground,
    className,
  });

  return (
    <PressableFeedback.Highlight
      className={highlightClassName}
      animation={animation}
    />
  );
}

// --------------------------------------------------

/**
 * The wave from the touch point, in the variant's color
 * (`feedbackVariant="scale-ripple"`).
 */
function ButtonRipple({
  className,
  animation,
}: {
  className?: ElementSlots<'ripple'>['ripple'];
  animation?: ButtonRippleAnimation;
}) {
  const { variant } = useButton();
  const hasThemeBackground = useHasDefaultThemeBackground();

  const rippleClassName = buttonClassNames.feedback({
    variant,
    hasThemeBackground,
    className,
  });

  const rippleClassNames = useMemo(
    () => ({ ripple: rippleClassName }),
    [rippleClassName]
  );

  return (
    <PressableFeedback.Ripple
      classNames={rippleClassNames}
      animation={animation}
    />
  );
}

// --------------------------------------------------

/**
 * The label resolves `className` before Reanimated sees the style, so a
 * state class (`data-[pressed=true]:text-*`) runs as a CSS transition.
 */
const MotionText = createMotionComponent(HeroText);

const ButtonLabel = forwardRef<TextRef, ButtonLabelProps>((props, ref) => {
  const { children, className, animation, ...restProps } = props;

  const { size, variant } = useButton();
  const { isPressed, isDisabled } = usePressableFeedback();

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const labelClassName = buttonClassNames.label({
    size,
    variant,
    className,
  });

  const transition = useMotionTransition({
    animation,
    defaults: LABEL_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ transition }),
    [transition]
  );

  return (
    <MotionText
      ref={ref}
      className={labelClassName}
      motionLayer={motionLayer}
      {...restProps}
      {...toDataAttributes({ pressed: isPressed, disabled: isDisabled })}
    >
      {children}
    </MotionText>
  );
});

// --------------------------------------------------

ButtonRoot.displayName = DISPLAY_NAME.BUTTON_ROOT;
ButtonLabel.displayName = DISPLAY_NAME.BUTTON_LABEL;
ButtonBackground.displayName = DISPLAY_NAME.BUTTON_BACKGROUND;

/**
 * Compound Button component with sub-components.
 *
 * @component Button - Main button container wrapping `PressableFeedback`. `feedbackVariant`
 * picks its press feedback: the press scale with a highlight (default), with a ripple, alone,
 * or none. The overlay takes the variant's color; `classNames.highlight` / `classNames.ripple`
 * replace it and `animation.highlight` / `animation.ripple` time it. The root carries
 * `data-pressed` / `data-disabled`, so pressed and disabled looks are classes. String children
 * are automatically rendered as a label.
 *
 * @component Button.Label - Text content of the button. Inherits size and variant styling
 * from the parent Button context.
 *
 * @component Button.Background - Absolute-fill background container behind the
 * secondary / tertiary variant's button surface. With no children, the active
 * library theme decides the default content (e.g. a glass blur layer);
 * pass children to host custom content with the same positioning and clipping.
 *
 * Props flow from Button to sub-components via context (size, variant, isDisabled).
 *
 * @see Full documentation: https://heroui.com/docs/native/components/button
 */
const CompoundButton = Object.assign(ButtonRoot, {
  /** Button label - renders text or custom content */
  Label: ButtonLabel,
  /** Button background - absolute-fill container behind the button surface */
  Background: ButtonBackground,
});

export { useButton };
export default CompoundButton;
