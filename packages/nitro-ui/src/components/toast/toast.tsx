import { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import { View, processColor, type ViewRef } from 'nitro-ui-renderer';
import { RendererContext } from '../../helpers/internal/renderer-context';
import type { ToastStackAnimation } from 'heroui-nitro-toast';
import { useResolveClassNames, useUniwind } from 'uniwind';
import { CloseIcon, HeroText } from '../../helpers/internal/components';
import { useMergedRef } from '../../helpers/internal/hooks';
import { Render } from '../../primitives';
import { useToastConfig } from '../../providers/toast/toast-config.context';
import { useToastItemView } from '../../providers/toast/toast-item.context';
import { Button } from '../button';
import { DISPLAY_NAME, STACK_ANIMATION_DEFAULTS } from './toast.constants';
import { toastClassNames } from './toast.styles';
import type {
  DefaultToastProps,
  ToastActionProps,
  ToastBackgroundProps,
  ToastCloseProps,
  ToastContextValue,
  ToastDescriptionProps,
  ToastRootAnimation,
  ToastRootProps,
  ToastTitleProps,
} from './toast.types';

const ToastContext = createContext<ToastContextValue>({ variant: 'default' });

const useToastContext = () => useContext(ToastContext);

/** The native stack animation for a root `animation` value (durations in seconds). */
function toStackAnimation(animation: ToastRootAnimation | undefined): ToastStackAnimation {
  const config = typeof animation === 'object' ? animation : undefined;
  const pick = (value: { value?: [number, number]; timingConfig?: { duration?: number } } | undefined, fallback: [number, number]) => ({
    value: value?.value ?? fallback,
    duration: (value?.timingConfig?.duration ?? STACK_ANIMATION_DEFAULTS.duration) / 1000,
  });
  const opacity = pick(config?.opacity, STACK_ANIMATION_DEFAULTS.opacity);
  const translateY = pick(config?.translateY, STACK_ANIMATION_DEFAULTS.translateY);
  const scale = pick(config?.scale, STACK_ANIMATION_DEFAULTS.scale);
  return {
    opacityStart: opacity.value[0],
    opacityEnd: opacity.value[1],
    opacityDuration: opacity.duration,
    translateYStart: translateY.value[0],
    translateYEnd: translateY.value[1],
    translateYDuration: translateY.duration,
    scaleStart: scale.value[0],
    scaleEnd: scale.value[1],
    scaleDuration: scale.duration,
  };
}

// --------------------------------------------------

/** Absolute-fill container behind the toast surface; give it children for a custom background. */
function ToastBackground({ className, ...rest }: ToastBackgroundProps) {
  return <View className={toastClassNames.background({ className })} {...rest} />;
}

// --------------------------------------------------

/**
 * The toast surface, like heroui-native's `Toast`. Its stack behavior (position, height, covers,
 * enter and exit, swipe) runs natively: this sets it up on the toast's native view.
 */
function ToastRoot({
  children,
  variant: localVariant,
  placement: localPlacement,
  animation: localAnimation,
  isSwipeable: localIsSwipeable,
  isAnimatedStyleActive = true,
  background,
  render,
  className,
  style,
  ref,
  id,
  hide,
  // Toast component props the surface doesn't use.
  show: _show,
  index: _index,
  total: _total,
  heights: _heights,
  maxVisibleToasts: _maxVisibleToasts,
  ...rest
}: ToastRootProps) {
  const globalConfig = useToastConfig();
  const variant = localVariant ?? globalConfig?.variant ?? 'default';
  const placement = localPlacement ?? globalConfig?.placement ?? 'top';
  const animation = localAnimation ?? globalConfig?.animation;
  const isSwipeable = localIsSwipeable ?? globalConfig?.isSwipeable ?? true;
  const isAnimated = animation !== false && animation !== 'disabled' && animation !== 'disable-all';

  const rootClassName = toastClassNames.root({ className });
  const resolved = useResolveClassNames(rootClassName) as { backgroundColor?: string; borderRadius?: number };
  // The covers that hide a stacked toast's content take the surface's color and shape.
  const coverColor = style?.background ?? resolved.backgroundColor;
  const cornerRadius = style?.cornerRadius ?? resolved.borderRadius ?? 0;
  const { theme } = useUniwind();
  const isDark = theme === 'dark' || theme.endsWith('-dark');
  const stackAnimation = useMemo(() => toStackAnimation(animation), [animation]);

  const itemView = useToastItemView();
  useLayoutEffect(() => {
    if (!itemView) return;
    itemView.placement = placement;
    itemView.isSwipeable = isSwipeable;
    itemView.isAnimated = isAnimated;
    itemView.isStackStyleActive = isAnimatedStyleActive;
    itemView.stackAnimation = stackAnimation;
    itemView.coverColor = typeof coverColor === 'string' || typeof coverColor === 'number' ? processColor(coverColor) : undefined;
    itemView.surfaceCornerRadius = typeof cornerRadius === 'number' ? cornerRadius : 0;
    // heroui's overlay shadow (Uniwind's NitroUI bridge drops `box-shadow`), light themes only.
    itemView.hasShadow = !isDark;
  }, [itemView, placement, isSwipeable, isAnimated, isAnimatedStyleActive, stackAnimation, coverColor, cornerRadius, isDark]);

  // The surface's horizontal frame in the toast, so the native shadow and covers follow a surface
  // narrower than the stack (a centered pill) instead of the full width.
  const renderer = useContext(RendererContext);
  const rootRef = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(rootRef, ref);
  useLayoutEffect(() => {
    if (!itemView || renderer === undefined) return undefined;
    const followSurface = () => {
      const root = rootRef.current;
      if (root === null) return;
      const { x, width } = root.getFrame();
      const toastWidth = itemView.getFrame().width;
      const isFullWidth = x <= 0 && width >= toastWidth;
      itemView.surfaceX = isFullWidth ? 0 : x;
      itemView.surfaceWidth = isFullWidth ? 0 : width;
    };
    followSurface();
    return renderer.addLayoutListener(followSurface);
  }, [itemView, renderer]);

  const contextValue = useMemo(() => ({ variant, hide, id }), [variant, hide, id]);

  return (
    <ToastContext.Provider value={contextValue}>
      <Render.View
        render={render}
        ref={mergedRef}
        className={rootClassName}
        style={{ cornerCurve: 'continuous', ...style }}
        {...rest}
      >
        {background === undefined ? <ToastBackground /> : background}
        {children}
      </Render.View>
    </ToastContext.Provider>
  );
}

// --------------------------------------------------

function ToastTitle({ className, ...rest }: ToastTitleProps) {
  const { variant } = useToastContext();
  return <HeroText className={toastClassNames.label({ variant, className })} {...rest} />;
}

function ToastDescription({ className, ...rest }: ToastDescriptionProps) {
  return <HeroText className={toastClassNames.description({ className })} {...rest} />;
}

// --------------------------------------------------

/** An action button; its variant follows the toast's unless set. */
function ToastAction({ variant, size = 'sm', className, ...rest }: ToastActionProps) {
  const { variant: toastVariant } = useToastContext();
  const buttonVariant = variant ?? (toastVariant === 'accent' ? 'primary' : toastVariant === 'danger' ? 'danger' : 'tertiary');
  return (
    <Button
      variant={buttonVariant}
      size={size}
      className={toastClassNames.action({ variant: toastVariant, className })}
      {...rest}
    />
  );
}

/** An icon-only button that hides its toast. */
function ToastClose({ children, iconProps, size = 'sm', className, onPress, ...rest }: ToastCloseProps) {
  const { hide, id } = useToastContext();
  return (
    <Button
      variant="ghost"
      size={size}
      isIconOnly
      className={className}
      onPress={() => {
        if (hide && id) hide(id);
        onPress?.();
      }}
      {...rest}
    >
      {children ?? <CloseIcon size={iconProps?.size ?? 16} color={iconProps?.color} />}
    </Button>
  );
}

// --------------------------------------------------

/** The toast `toast.show()` renders for a string or a config object. */
export function DefaultToast(props: DefaultToastProps) {
  const globalConfig = useToastConfig();
  const {
    id,
    variant: localVariant,
    placement: localPlacement,
    isSwipeable: localIsSwipeable,
    animation: localAnimation,
    label,
    description,
    actionLabel,
    onActionPress,
    icon,
    hide,
    show,
    ...toastComponentProps
  } = props;
  return (
    <ToastRoot
      id={id}
      variant={localVariant ?? globalConfig?.variant ?? 'default'}
      placement={localPlacement ?? globalConfig?.placement ?? 'top'}
      isSwipeable={localIsSwipeable ?? globalConfig?.isSwipeable}
      animation={localAnimation ?? globalConfig?.animation}
      className="flex-row gap-3"
      hide={hide}
      show={show}
      {...toastComponentProps}
    >
      {icon ? <View>{icon}</View> : null}
      <View className="flex-1">
        {label ? <ToastTitle>{label}</ToastTitle> : null}
        {description ? <ToastDescription>{description}</ToastDescription> : null}
      </View>
      {actionLabel ? <ToastAction onPress={() => onActionPress?.({ show, hide })}>{actionLabel}</ToastAction> : null}
    </ToastRoot>
  );
}

// --------------------------------------------------

ToastRoot.displayName = DISPLAY_NAME.TOAST_ROOT;
ToastBackground.displayName = DISPLAY_NAME.TOAST_BACKGROUND;
ToastTitle.displayName = DISPLAY_NAME.TOAST_TITLE;
ToastDescription.displayName = DISPLAY_NAME.TOAST_DESCRIPTION;
ToastAction.displayName = DISPLAY_NAME.TOAST_ACTION;
ToastClose.displayName = DISPLAY_NAME.TOAST_CLOSE;

/**
 * Compound Toast component, like heroui-native's.
 *
 * @component Toast - The toast surface. Its stack position, swipe and motion run natively.
 * @component Toast.Background - Absolute-fill layer behind the surface (`background` prop).
 * @component Toast.Title - The toast's title, colored by variant.
 * @component Toast.Description - Its description.
 * @component Toast.Action - An action button; its variant follows the toast's.
 * @component Toast.Close - An icon-only button that hides the toast.
 */
const CompoundToast = Object.assign(ToastRoot, {
  Background: ToastBackground,
  Title: ToastTitle,
  Description: ToastDescription,
  Action: ToastAction,
  Close: ToastClose,
});

export default CompoundToast;
