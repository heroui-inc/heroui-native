import {
  createContext,
  forwardRef,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import type { GestureResponderEvent } from 'react-native';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';
import { cn } from '../../helpers/external/utils';
import {
  CheckIcon,
  ChevronDownIcon,
  HeroText,
  isFullWindow,
  OverlayLayer,
  PortalGestureRoot,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import { PopupSheetContent } from '../../helpers/internal/components/popup-sheet-content';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import {
  usePopupDialogContentAnimation,
  usePopupOverlayAnimation,
  usePopupPopoverContentMotion,
  usePopupRootAnimation,
} from '../../helpers/internal/hooks';
import {
  createMotionComponent,
  resolvePressableStyle,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import type {
  PressableRef,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import { toDataAttributes } from '../../helpers/internal/utils';
import { useIsInPortalScope } from '../../primitives/portal/portal';
import * as SelectPrimitives from '../../primitives/select';
import * as SelectPrimitivesTypes from '../../primitives/select/select.types';
import type { BottomSheetRef } from '../bottom-sheet/bottom-sheet.types';
import { CloseButton } from '../close-button';
import {
  SelectAnimationProvider,
  useSelectAnimation,
} from './select.animation';
import {
  DEFAULT_ALIGN_OFFSET,
  DEFAULT_ICON_SIZE,
  DEFAULT_INSETS,
  DEFAULT_OFFSET,
  DISPLAY_NAME,
  ITEM_MOTION,
  TRIGGER_INDICATOR_MOTION,
} from './select.constants';
import { selectClassNames, selectStyleSheet } from './select.styles';
import type {
  SelectCloseProps,
  SelectContentBackgroundProps,
  SelectContentBottomSheetProps,
  SelectContentDialogProps,
  SelectContentPopoverProps,
  SelectContentProps,
  SelectItemDescriptionProps,
  SelectItemIndicatorProps,
  SelectItemLabelProps,
  SelectItemProps,
  SelectItemRenderProps,
  SelectListLabelProps,
  SelectOverlayProps,
  SelectPortalProps,
  SelectRootProps,
  SelectTriggerBackgroundProps,
  SelectTriggerIndicatorProps,
  SelectTriggerProps,
  SelectValueProps,
} from './select.types';

const AnimatedOverlay = Animated.createAnimatedComponent(
  SelectPrimitives.Overlay
);

const AnimatedPopoverContent = Animated.createAnimatedComponent(
  SelectPrimitives.PopoverContent
);

/**
 * These parts resolve `className` before Reanimated sees the style, so a
 * change of class between states (`data-open`, `data-ready`,
 * `data-pressed`) runs as a CSS transition.
 */
const MotionPopoverContent = createMotionComponent(
  SelectPrimitives.PopoverContent
);

const MotionTriggerIndicator = createMotionComponent(
  SelectPrimitives.TriggerIndicator
);

const MotionItem = createMotionComponent(SelectPrimitives.Item);

/**
 * A custom `entering` plays on mount, once the content is placed (the hidden
 * probe measures the placed look too)
 */
const PLACED = toDataAttributes({ ready: true });

const useSelect = SelectPrimitives.useRootContext;

const useSelectItem = SelectPrimitives.useItemContext;

/** An item's state as data attributes, carried by its label, description and indicator */
const ItemDataContext = createContext(
  toDataAttributes({ selected: false, pressed: false, disabled: false })
);

/** The icons take their color from a class (`colorClassName`) */
const StyledChevronDownIcon = withUniwind(ChevronDownIcon);
const StyledCheckIcon = withUniwind(CheckIcon);

// --------------------------------------------------

function SelectRoot<M extends SelectPrimitivesTypes.SelectionMode = 'single'>({
  children,
  ref,
  isOpen,
  isDefaultOpen,
  onOpenChange,
  animation,
  ...props
}: SelectRootProps<M> & {
  ref?: React.Ref<SelectPrimitivesTypes.RootRef>;
}) {
  const {
    progress,
    isDragging,
    isGestureReleaseAnimationRunning,
    isAllAnimationsDisabled,
  } = usePopupRootAnimation({
    animation,
  });

  const animationContextValue = useMemo(
    () => ({
      progress,
      isDragging,
      isGestureReleaseAnimationRunning,
    }),
    [progress, isDragging, isGestureReleaseAnimationRunning]
  );

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <SelectAnimationProvider value={animationContextValue}>
        <SelectPrimitives.Root
          ref={ref}
          isOpen={isOpen}
          isDefaultOpen={isDefaultOpen}
          onOpenChange={onOpenChange}
          {...props}
        >
          {children}
        </SelectPrimitives.Root>
      </SelectAnimationProvider>
    </AnimationSettingsProvider>
  );
}

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the default
 * variant's trigger surface. With no `children`, the active library theme
 * decides the default content: `glass` renders a `GlassView` blur layer;
 * other themes render nothing. Pass `children` to host arbitrary content
 * (gradients, images) with the container's positioning and clipping applied.
 */
const SelectTriggerBackground = forwardRef<
  ViewRef,
  SelectTriggerBackgroundProps
>(({ className, ...props }, ref) => {
  const triggerBackgroundClassName = selectClassNames.triggerBackground({
    className,
  });

  return (
    <ThemeBackground
      ref={ref}
      className={triggerBackgroundClassName}
      fallbackColor="surface"
      {...props}
    />
  );
});

// --------------------------------------------------

const SelectTrigger = forwardRef<
  SelectPrimitivesTypes.TriggerRef,
  SelectTriggerProps
>(
  (
    {
      variant = 'default',
      isDisabled: isDisabledProp,
      className,
      children,
      background,
      onPressIn,
      onPressOut,
      ...props
    },
    ref
  ) => {
    const { isOpen, isDisabled: isRootDisabled } = useSelect();
    const hasDefaultThemeBackground = useHasDefaultThemeBackground();

    // The root disables every trigger; a trigger can only add to it
    const isDisabled = Boolean(isDisabledProp || isRootDisabled);

    const { isPressed, handlePressIn, handlePressOut } = usePressState({
      onPressIn,
      onPressOut,
    });

    const triggerClassName = selectClassNames.trigger({
      variant,
      className,
    });

    /**
     * Background layer rendered behind the trigger surface.
     * - `undefined`: theme-aware default for the default variant when the
     *   active theme registers default background content
     * - custom node: replaces the default layer
     * - `null`: removes the layer
     * Skipped entirely when `asChild` is set — the Slot pattern requires a
     * single child element.
     */
    const backgroundElement = props.asChild ? null : background !==
      undefined ? (
      background
    ) : hasDefaultThemeBackground && variant === 'default' ? (
      <SelectTriggerBackground />
    ) : null;

    return (
      <SelectPrimitives.Trigger
        ref={ref}
        className={triggerClassName}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        {...props}
        isDisabled={isDisabled}
        {...toDataAttributes({
          open: isOpen,
          disabled: isDisabled,
          pressed: isPressed,
        })}
      >
        {backgroundElement == null ? (
          children
        ) : (
          <>
            {backgroundElement}
            {children}
          </>
        )}
      </SelectPrimitives.Trigger>
    );
  }
);

// --------------------------------------------------

const SelectValue = forwardRef<
  SelectPrimitivesTypes.ValueRef,
  SelectValueProps
>(({ className, ...props }, ref) => {
  const { value } = useSelect();

  // The placeholder shows while no value is selected
  const hasValue = Array.isArray(value)
    ? value.length > 0
    : Boolean(value?.value);

  const valueClassName = selectClassNames.value({ className });

  return (
    <SelectPrimitives.Value
      ref={ref}
      className={valueClassName}
      {...props}
      {...toDataAttributes({ placeholder: !hasValue })}
    />
  );
});

// --------------------------------------------------

const SelectTriggerIndicator = forwardRef<ViewRef, SelectTriggerIndicatorProps>(
  (props, ref) => {
    const { children, className, iconProps, animation, style, ...restProps } =
      props;

    const { isOpen } = useSelect();

    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    const triggerIndicatorClassName = selectClassNames.triggerIndicator({
      className,
    });

    const transition = useMotionTransition({
      animation,
      defaults: TRIGGER_INDICATOR_MOTION,
      isAllAnimationsDisabled,
    });

    const motionLayer = useMemo<MotionLayer>(
      () => ({ transition }),
      [transition]
    );

    const dataAttributes = toDataAttributes({ open: isOpen });

    return (
      <MotionTriggerIndicator
        ref={ref}
        className={triggerIndicatorClassName}
        style={style}
        motionLayer={motionLayer}
        {...restProps}
        {...dataAttributes}
      >
        {children ?? (
          <StyledChevronDownIcon
            size={iconProps?.size}
            defaultSize={DEFAULT_ICON_SIZE}
            className={iconProps?.className}
            color={iconProps?.color}
            colorClassName={selectClassNames.triggerIndicatorIcon({
              className: iconProps?.colorClassName,
            })}
            {...dataAttributes}
          />
        )}
      </MotionTriggerIndicator>
    );
  }
);

// --------------------------------------------------

const SelectPortal = ({
  className,
  children,
  hostName,
  fullWindow = false,
  ...props
}: SelectPortalProps) => {
  const { presentation } = useSelect();
  const isInPortalScope = useIsInPortalScope() && hostName === undefined;

  const portalClassName = selectClassNames.portal({ className });

  /**
   * The bottom sheet presents natively above everything, so it renders in
   * place: no portal and no overlay layer.
   */
  if (presentation === 'bottom-sheet') {
    return (
      <SelectPrimitives.Portal hostName={hostName} {...props}>
        {children}
      </SelectPrimitives.Portal>
    );
  }

  return (
    <SelectPrimitives.Portal
      hostName={hostName}
      inPlace={isFullWindow(fullWindow)}
      {...props}
    >
      <OverlayLayer fullWindow={fullWindow} isInPortalScope={isInPortalScope}>
        <View className={portalClassName} pointerEvents="box-none">
          {children}
        </View>
      </OverlayLayer>
    </SelectPrimitives.Portal>
  );
};

// --------------------------------------------------

const SelectOverlay = forwardRef<
  SelectPrimitivesTypes.OverlayRef,
  SelectOverlayProps
>(({ className, style, animation, ...props }, ref) => {
  const { isOpen, presentation } = useSelect();
  const { progress, isDragging, isGestureReleaseAnimationRunning } =
    useSelectAnimation();

  const overlayClassName = selectClassNames.overlay({
    className,
  });

  const { rContainerStyle, entering, exiting } = usePopupOverlayAnimation({
    progress: presentation === 'dialog' ? progress : undefined,
    isDragging: presentation === 'dialog' ? isDragging : undefined,
    isGestureReleaseAnimationRunning:
      presentation === 'dialog' ? isGestureReleaseAnimationRunning : undefined,
    animation,
  });

  // The opacity worklet runs on a view of its own, so the overlay's
  // className and `style` (an `opacity-*` class, the app's own worklet)
  // are never overridden
  const motionStyle = [StyleSheet.absoluteFill, rContainerStyle];

  // The bottom sheet dims the screen natively.
  if (presentation === 'bottom-sheet') {
    return null;
  }

  return (
    <Animated.View
      entering={entering}
      exiting={exiting}
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
    >
      <Animated.View style={motionStyle} pointerEvents="box-none">
        <AnimatedOverlay
          ref={ref}
          className={overlayClassName}
          style={style}
          pointerEvents={isOpen ? 'auto' : 'none'}
          {...props}
        />
      </Animated.View>
    </Animated.View>
  );
});

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the select
 * content (shared by popover and dialog presentations). With no `children`,
 * the active library theme decides the default content: `glass` renders a
 * `GlassView` blur layer; other themes render nothing. Pass `children` to
 * host arbitrary content (gradients, images) with the container's
 * positioning and clipping applied.
 */
const SelectContentBackground = forwardRef<
  ViewRef,
  SelectContentBackgroundProps
>(({ className, ...props }, ref) => {
  const contentBackgroundClassName = selectClassNames.contentBackground({
    className,
  });

  return (
    <ThemeBackground
      ref={ref}
      className={contentBackgroundClassName}
      {...props}
    />
  );
});

// --------------------------------------------------

const SelectContentPopover = forwardRef<
  SelectPrimitivesTypes.ContentRef,
  SelectContentProps & { presentation?: 'popover' }
>(
  (
    {
      placement = 'bottom',
      align = 'center',
      avoidCollisions = true,
      offset = DEFAULT_OFFSET,
      alignOffset = DEFAULT_ALIGN_OFFSET,
      className,
      children,
      background,
      style,
      animation,
      ...props
    },
    ref
  ) => {
    const { contentLayout } = useSelect();

    const safeAreaInsets = useSafeAreaInsets();
    const { height: screenHeight } = useWindowDimensions();

    // Initially useRelativePosition returns { position: 'absolute', opacity: 0, top: dimensions.height }
    // So we need to wait for the content to be ready before showing it
    const isReady = Boolean(contentLayout?.y && contentLayout.y < screenHeight);

    const insets = {
      top: DEFAULT_INSETS.top + safeAreaInsets.top,
      bottom: DEFAULT_INSETS.bottom + safeAreaInsets.bottom,
      left: DEFAULT_INSETS.left + safeAreaInsets.left,
      right: DEFAULT_INSETS.right + safeAreaInsets.right,
    };

    const contentClassName = selectClassNames.content({
      className,
    });

    const { motionLayer, isCustomEntering, entering, exiting } =
      usePopupPopoverContentMotion({
        placement,
        offset,
        animation,
        isReady,
        base: selectStyleSheet.contentContainer,
      });

    /**
     * Background layer rendered behind the select content. `undefined`
     * falls back to the theme-aware default; `null` removes the layer.
     */
    const backgroundElement =
      background === undefined ? <SelectContentBackground /> : background;

    const contentChildren = (
      <>
        {backgroundElement}
        {children}
      </>
    );

    // Single-mount path: the content subtree is rendered once and its CSS
    // entrance runs once it has been measured and positioned (`data-ready`).
    if (!isCustomEntering) {
      return (
        // The wrapper must fill the portal: Android only dispatches native
        // touches to children inside their parent's bounds, so a zero-height
        // wrapper breaks native scrolling (e.g. a `ScrollView`) in the content.
        <Animated.View
          exiting={exiting}
          collapsable={false}
          style={selectStyleSheet.contentWrapper}
          pointerEvents="box-none"
        >
          <MotionPopoverContent
            ref={ref}
            placement={placement}
            align={align}
            avoidCollisions={avoidCollisions}
            offset={offset}
            alignOffset={alignOffset}
            insets={insets}
            collapsable={false}
            pointerEvents={isReady ? undefined : 'none'}
            className={contentClassName}
            style={style}
            motionLayer={motionLayer}
            {...props}
            {...toDataAttributes({ ready: isReady })}
          >
            {contentChildren}
          </MotionPopoverContent>
        </Animated.View>
      );
    }

    // Fallback path: a custom entering Keyframe was provided, which must fire
    // on mount, so a hidden probe measures the content before the visible node
    // mounts and plays the Keyframe.
    return (
      <>
        {isReady && (
          <AnimatedPopoverContent
            ref={ref}
            entering={entering}
            exiting={exiting}
            placement={placement}
            align={align}
            avoidCollisions={avoidCollisions}
            offset={offset}
            alignOffset={alignOffset}
            insets={insets}
            className={contentClassName}
            style={[selectStyleSheet.contentContainer, style]}
            {...props}
            {...PLACED}
          >
            {contentChildren}
          </AnimatedPopoverContent>
        )}
        <AnimatedPopoverContent
          placement={placement}
          accessible={false}
          accessibilityElementsHidden={true}
          importantForAccessibility="no"
          pointerEvents="none"
          collapsable={false}
          align={align}
          avoidCollisions={avoidCollisions}
          offset={offset}
          alignOffset={alignOffset}
          insets={insets}
          className={cn(contentClassName, 'absolute opacity-0')}
          style={[selectStyleSheet.contentContainer, style]}
          {...props}
          {...PLACED}
        >
          {children}
        </AnimatedPopoverContent>
      </>
    );
  }
);

// --------------------------------------------------

const SelectContentBottomSheet = forwardRef<
  BottomSheetRef,
  SelectContentBottomSheetProps
>(({ children, presentation: _presentation, ...props }, ref) => {
  const { isOpen, onOpenChange } = useSelect();

  return (
    <PopupSheetContent
      ref={ref}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      {...props}
    >
      {children}
    </PopupSheetContent>
  );
});

// --------------------------------------------------

const SelectContentDialog = forwardRef<
  SelectPrimitivesTypes.ContentRef,
  SelectContentProps & { presentation: 'dialog' }
>(
  (
    {
      className,
      classNames,
      styles,
      style,
      children,
      background,
      animation,
      isSwipeable = true,
      ...props
    },
    ref
  ) => {
    const { isOpen, onOpenChange } = useSelect();

    const { progress, isDragging, isGestureReleaseAnimationRunning } =
      useSelectAnimation();

    const { wrapper, content } = selectClassNames.dialogContent();

    const wrapperClassName = wrapper({ className: classNames?.wrapper });
    /** `className` styles the content, like `classNames.content` */
    const contentClassName = content({
      className: [className, classNames?.content],
    });

    const dragContainerRef = useRef<ViewRef>(null);

    const {
      contentY,
      contentHeight,
      panGesture,
      rDragContainerStyle,
      entering,
      exiting,
    } = usePopupDialogContentAnimation({
      progress,
      isDragging,
      isGestureReleaseAnimationRunning,
      isOpen,
      onOpenChange,
      animation,
      isSwipeable,
    });

    useLayoutEffect(() => {
      dragContainerRef.current?.measure(
        (_x, _y, _width, height, _pageX, pageY) => {
          contentY.set(pageY);
          contentHeight.set(height);
        }
      );
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /**
     * Background layer rendered behind the select content. `undefined`
     * falls back to the theme-aware default; `null` removes the layer.
     */
    const backgroundElement =
      background === undefined ? <SelectContentBackground /> : background;

    return (
      <View
        className={wrapperClassName}
        style={styles?.wrapper}
        pointerEvents="box-none"
      >
        <PortalGestureRoot>
          <GestureDetector gesture={panGesture}>
            <Animated.View
              ref={dragContainerRef}
              pointerEvents="box-none"
              entering={entering}
              exiting={exiting}
              collapsable={false}
            >
              <Animated.View
                style={rDragContainerStyle}
                pointerEvents="box-none"
              >
                <SelectPrimitives.DialogContent
                  ref={ref}
                  className={contentClassName}
                  style={[
                    selectStyleSheet.contentContainer,
                    styles?.content,
                    style,
                  ]}
                  {...props}
                >
                  {backgroundElement}
                  {children}
                </SelectPrimitives.DialogContent>
              </Animated.View>
            </Animated.View>
          </GestureDetector>
        </PortalGestureRoot>
      </View>
    );
  }
);

// --------------------------------------------------

const SelectContent = forwardRef<
  SelectPrimitivesTypes.ContentRef | BottomSheetRef,
  SelectContentProps
>((props, ref) => {
  const presentation = props.presentation || 'popover';
  const { presentation: contextPresentation } = useSelect();

  if (__DEV__) {
    if (presentation !== contextPresentation) {
      throw new Error(
        `Select.Content presentation prop ("${props.presentation}") does not match Select.Root presentation prop ("${contextPresentation}"). They must be the same.`
      );
    }
  }

  if (presentation === 'bottom-sheet') {
    return (
      <SelectContentBottomSheet
        ref={ref as React.Ref<BottomSheetRef>}
        {...(props as SelectContentBottomSheetProps)}
      />
    );
  }

  if (presentation === 'dialog') {
    return (
      <SelectContentDialog
        ref={ref as React.Ref<SelectPrimitivesTypes.ContentRef>}
        {...(props as SelectContentDialogProps)}
      />
    );
  }

  return (
    <SelectContentPopover
      ref={ref as React.Ref<SelectPrimitivesTypes.ContentRef>}
      {...(props as SelectContentPopoverProps)}
    />
  );
});

// --------------------------------------------------

const SelectClose = forwardRef<PressableRef, SelectCloseProps>((props, ref) => {
  const { onPress: onPressProp, ...restProps } = props;
  const { onOpenChange } = useSelect();

  const onPress = (ev: GestureResponderEvent) => {
    onOpenChange(false);
    if (typeof onPressProp === 'function') {
      onPressProp(ev);
    }
  };

  return <CloseButton ref={ref} onPress={onPress} {...restProps} />;
});

// --------------------------------------------------

const SelectItem = forwardRef<SelectPrimitivesTypes.ItemRef, SelectItemProps>(
  (
    {
      children,
      className,
      style,
      disabled = false,
      value: itemValue,
      label,
      animation,
      onPressIn,
      onPressOut,
      ...props
    },
    ref
  ) => {
    const { value } = useSelect();

    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    const { isPressed, handlePressIn, handlePressOut } = usePressState({
      onPressIn,
      onPressOut,
    });

    const isSelected = Array.isArray(value)
      ? value.some((v) => v?.value === itemValue)
      : value?.value === itemValue;
    const isDisabled = disabled ?? false;

    const itemClassName = selectClassNames.item({ className });

    const transition = useMotionTransition({
      animation,
      defaults: ITEM_MOTION,
      isAllAnimationsDisabled,
    });

    const motionLayer = useMemo<MotionLayer>(
      () => ({ transition }),
      [transition]
    );

    const dataAttributes = useMemo(
      () =>
        toDataAttributes({
          selected: isSelected,
          pressed: isPressed,
          disabled: isDisabled,
        }),
      [isSelected, isPressed, isDisabled]
    );

    const renderProps: SelectItemRenderProps = {
      isSelected,
      value: itemValue,
      isDisabled,
      isPressed,
    };

    const content =
      typeof children === 'function'
        ? children(renderProps)
        : (children ?? (
            <>
              <SelectItemLabel />
              <SelectItemIndicator />
            </>
          ));

    return (
      <ItemDataContext.Provider value={dataAttributes}>
        <MotionItem
          ref={ref}
          className={itemClassName}
          style={resolvePressableStyle(style, isPressed)}
          motionLayer={motionLayer}
          disabled={disabled}
          value={itemValue}
          label={label}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          {...props}
          {...dataAttributes}
        >
          {content}
        </MotionItem>
      </ItemDataContext.Provider>
    );
  }
);

// --------------------------------------------------

const SelectItemLabel = forwardRef<
  SelectPrimitivesTypes.ItemLabelRef,
  SelectItemLabelProps
>(({ className, ...props }, ref) => {
  const { label } = useSelectItem();
  const dataAttributes = useContext(ItemDataContext);

  const itemLabelClassName = selectClassNames.itemLabel({ className });

  return (
    <HeroText
      ref={ref}
      accessibilityRole="text"
      className={itemLabelClassName}
      {...props}
      {...dataAttributes}
    >
      {label}
    </HeroText>
  );
});

// --------------------------------------------------

const SelectItemDescription = forwardRef<TextRef, SelectItemDescriptionProps>(
  ({ className, ...props }, ref) => {
    const dataAttributes = useContext(ItemDataContext);

    const itemDescriptionClassName = selectClassNames.itemDescription({
      className,
    });

    return (
      <HeroText
        ref={ref}
        accessibilityRole="summary"
        className={itemDescriptionClassName}
        {...props}
        {...dataAttributes}
      />
    );
  }
);

// --------------------------------------------------

const SelectItemIndicator = forwardRef<
  SelectPrimitivesTypes.ItemIndicatorRef,
  SelectItemIndicatorProps
>(({ className, children, iconProps, ...props }, ref) => {
  const dataAttributes = useContext(ItemDataContext);

  const itemIndicatorClassName = selectClassNames.itemIndicator({ className });

  return (
    <SelectPrimitives.ItemIndicator
      ref={ref}
      className={itemIndicatorClassName}
      {...props}
      {...dataAttributes}
    >
      {children || (
        <StyledCheckIcon
          size={iconProps?.size}
          defaultSize={16}
          className={iconProps?.className}
          color={iconProps?.color}
          colorClassName={selectClassNames.itemIndicatorIcon({
            className: iconProps?.colorClassName,
          })}
          {...dataAttributes}
        />
      )}
    </SelectPrimitives.ItemIndicator>
  );
});

// --------------------------------------------------

const SelectListLabel = forwardRef<
  SelectPrimitivesTypes.GroupLabelRef,
  SelectListLabelProps
>(({ className, ...props }, ref) => {
  const listLabelClassName = selectClassNames.listLabel({
    className,
  });

  return (
    <HeroText
      ref={ref}
      className={listLabelClassName}
      accessibilityRole="header"
      {...props}
    />
  );
});

// --------------------------------------------------

SelectRoot.displayName = DISPLAY_NAME.ROOT;
SelectTrigger.displayName = DISPLAY_NAME.TRIGGER;
SelectTriggerBackground.displayName = DISPLAY_NAME.TRIGGER_BACKGROUND;
SelectTriggerIndicator.displayName = DISPLAY_NAME.TRIGGER_INDICATOR;
SelectValue.displayName = DISPLAY_NAME.VALUE;
SelectPortal.displayName = DISPLAY_NAME.PORTAL;
SelectOverlay.displayName = DISPLAY_NAME.OVERLAY;
SelectContent.displayName = DISPLAY_NAME.CONTENT;
SelectContentBackground.displayName = DISPLAY_NAME.CONTENT_BACKGROUND;
SelectClose.displayName = DISPLAY_NAME.CLOSE;
SelectItemDescription.displayName = DISPLAY_NAME.ITEM_DESCRIPTION;
SelectItem.displayName = DISPLAY_NAME.ITEM;
SelectItemLabel.displayName = DISPLAY_NAME.ITEM_LABEL;
SelectItemIndicator.displayName = DISPLAY_NAME.ITEM_INDICATOR;
SelectListLabel.displayName = DISPLAY_NAME.LIST_LABEL;

/**
 * Compound Select component with sub-components
 *
 * @component Select - Main container that manages open/close state, positioning,
 * value selection and provides context to child components. Handles placement, alignment, and collision detection.
 *
 * @component Select.Trigger - Clickable element that toggles the select visibility.
 * Wraps any child element with press handlers. Carries `data-open`,
 * `data-disabled` and `data-pressed`.
 *
 * @component Select.TriggerBackground - Absolute-fill background container
 * behind the default variant's trigger surface. With no children, the active
 * library theme decides the content (glass theme renders a blur layer with a
 * surface-matched fallback). Accepts children to host custom content such as
 * gradients with the container's positioning and clipping applied. Replaceable
 * via the `background` prop on Select.Trigger.
 *
 * @component Select.TriggerIndicator - Optional visual indicator showing open/close state.
 * Defaults to an animated chevron icon that rotates based on select state.
 * Supports custom animation configuration.
 *
 * @component Select.Value - Displays the selected value or placeholder text.
 * Automatically updates when selection changes. Carries `data-placeholder`.
 *
 * @component Select.Portal - Renders select content in a portal layer above other content.
 * Ensures proper stacking and positioning.
 *
 * @component Select.Overlay - Optional background overlay. Can be transparent or
 * semi-transparent to capture outside clicks.
 *
 * @component Select.Content - Container for select content with three presentation modes:
 * popover (default floating with positioning and collision detection), bottom sheet modal, or dialog modal.
 * Supports custom animations.
 *
 * @component Select.ContentBackground - Absolute-fill background container behind
 * the select content (popover and dialog presentations). With no children, the
 * active library theme decides the content (glass theme renders a blur layer).
 * Accepts children to host custom content such as gradients with the container's
 * positioning and clipping applied. Replaceable via the `background` prop on
 * Select.Content.
 *
 * @component Select.Item - Selectable option item. Handles selection state and press events.
 * Carries `data-selected`, `data-pressed` and `data-disabled`, and shares them
 * with its label, description and indicator.
 *
 * @component Select.ItemLabel - Displays the label text for an item.
 *
 * @component Select.ItemIndicator - Optional indicator shown for selected items.
 *
 * @component Select.ListLabel - Label for the list of items.
 *
 * @component Select.Close - Close button for the select.
 * Can accept custom children or uses default close icon.
 *
 * @component Select.ItemDescription - Optional description text for items with muted styling.
 *
 * Props flow from Select to sub-components via context (placement, align, offset, value, etc.).
 * The select automatically positions itself relative to the trigger element.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/select
 */
const Select = Object.assign(SelectRoot, {
  Trigger: SelectTrigger,
  /** @optional Theme-aware background container behind the trigger surface */
  TriggerBackground: SelectTriggerBackground,
  /** @optional Visual indicator showing open/close state (defaults to chevron) */
  TriggerIndicator: SelectTriggerIndicator,
  Value: SelectValue,
  Portal: SelectPortal,
  Overlay: SelectOverlay,
  Content: SelectContent,
  /** @optional Theme-aware background container behind the select content */
  ContentBackground: SelectContentBackground,
  Item: SelectItem,
  ItemLabel: SelectItemLabel,
  ItemDescription: SelectItemDescription,
  ItemIndicator: SelectItemIndicator,
  ListLabel: SelectListLabel,
  Close: SelectClose,
});

export { useSelect, useSelectAnimation, useSelectItem };
export default Select;
