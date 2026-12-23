import {
  createContext,
  forwardRef,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import type { GestureResponderEvent } from 'react-native';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';
import {
  CheckIcon,
  ChevronDownIcon,
  HeroText,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import { PopupSheetContent } from '../../helpers/internal/components/popup-sheet-content';
import { useAnimationSettings } from '../../helpers/internal/contexts';
import {
  createMotionComponent,
  resolvePressableStyle,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import {
  omitPositionerProps,
  PopupAnchoredContent,
  PopupDialogContent,
  PopupOverlay,
  PopupPortal,
  PopupRootProviders,
  PopupScrollArea,
  PopupTrigger,
  usePopupInsets,
  usePopupState,
  usePopupSwipeValues,
  type PopupScrollAreaRef,
} from '../../helpers/internal/popup';
import { useSignal } from '../../helpers/internal/store';
import type {
  PressableRef,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import {
  createContext as createInternalContext,
  toDataAttributes,
} from '../../helpers/internal/utils';
import type { PopupPositionerOptions } from '../../primitives/popup';
import * as PopupPrimitives from '../../primitives/popup';
import { composeRefs } from '../../primitives/render';
import * as SelectPrimitives from '../../primitives/select';
import * as SelectPrimitivesTypes from '../../primitives/select/select.types';
import { CloseButton } from '../close-button';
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
  UseSelectReturn,
} from './select.types';

/**
 * These parts resolve `className` before Reanimated sees the style, so a
 * change of class between states (`data-open`, `data-pressed`) runs as a
 * CSS transition.
 */
const MotionTriggerIndicator = createMotionComponent(
  SelectPrimitives.TriggerIndicator
);

const MotionItem = createMotionComponent(SelectPrimitives.Item);

/**
 * The state of the select this component is in: its value
 * (`value`, `onValueChange`, `selectionMode`) and its popup (`isOpen`,
 * `open()`, `close()`, `toggle()`).
 */
function useSelect(): UseSelectReturn {
  const popup = usePopupState();
  const selection = SelectPrimitives.useRootContext();
  return useMemo(() => ({ ...popup, ...selection }), [popup, selection]);
}

/**
 * The swipe of the select's content in the dialog presentation, as shared
 * values (`progress`, `isDragging`)
 */
const useSelectAnimation = usePopupSwipeValues;

const useSelectItem = SelectPrimitives.useItemContext;

/** The content's own props, without the groups of the other presentations */
type SelectContentCardProps = Omit<
  SelectContentProps,
  'dialogProps' | 'bottomSheetProps' | 'presentation'
> & { ref?: React.Ref<ViewRef> };

/** Where the selected item is, so the list opens with it in view */
const [SelectScrollProvider, useSelectScroll] = createInternalContext<{
  /** The first selected item tells the list where it is */
  registerSelected: (item: ViewRef | null) => void;
}>({ name: 'SelectScrollContext', strict: false });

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
  animation,
  ...props
}: SelectRootProps<M> & {
  ref?: React.Ref<SelectPrimitivesTypes.RootRef>;
}) {
  return (
    <PopupRootProviders animation={animation}>
      <SelectPrimitives.Root ref={ref} {...props}>
        {children}
      </SelectPrimitives.Root>
    </PopupRootProviders>
  );
}

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the trigger's
 * form field surface. With no `children`, the active library theme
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

function SelectTrigger({
  className,
  children,
  background,
  ...props
}: SelectTriggerProps) {
  const hasDefaultThemeBackground = useHasDefaultThemeBackground();

  // The trigger looks like a form field on its own element. An element
  // given to `render` (a Button, a plain Pressable) brings its own look
  const isField = props.render == null;

  const triggerClassName = selectClassNames.trigger({
    isField,
    className,
  });

  /**
   * Background layer rendered behind the trigger surface.
   * - `undefined`: theme-aware default for the form field look, when the
   *   active theme registers default background content
   * - custom node: replaces the default layer
   * - `null`: removes the layer
   * With `render` there is no default layer: the rendered element brings
   * its own look. A custom node still goes to it, as part of its children.
   */
  const backgroundElement =
    background !== undefined ? (
      background
    ) : hasDefaultThemeBackground && isField ? (
      <SelectTriggerBackground />
    ) : null;

  // A select trigger is a form field: its open look is a highlight, not a
  // scale (`select.css`)
  return (
    <PopupTrigger role="combobox" className={triggerClassName} {...props}>
      {backgroundElement == null ? (
        children
      ) : (
        <>
          {backgroundElement}
          {children}
        </>
      )}
    </PopupTrigger>
  );
}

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

function SelectPortal({ className, ...props }: SelectPortalProps) {
  const portalClassName = selectClassNames.portal({ className });

  return <PopupPortal className={portalClassName} {...props} />;
}

// --------------------------------------------------

function SelectOverlay({ className, ...props }: SelectOverlayProps) {
  const overlayClassName = selectClassNames.overlay({ className });

  return <PopupOverlay className={overlayClassName} {...props} />;
}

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

/**
 * The list area of a select card. When the card is limited to the room on
 * screen, the items scroll inside it, and it opens with the selected item
 * in view; a press on an item while the keyboard is up selects it.
 */
function SelectScrollArea({
  isScrollable,
  children,
}: {
  isScrollable: boolean;
  children: ReactNode;
}) {
  const store = PopupPrimitives.usePopupStore();
  // Anchored content is limited to the room on screen once it is placed
  const position = useSignal(store.position);

  const scrollRef = useRef<PopupScrollAreaRef>(null);
  const selectedRef = useRef<ViewRef | null>(null);
  const hasShownSelected = useRef(false);

  const context = useMemo(
    () => ({
      registerSelected: (item: ViewRef | null) => {
        // The first selected item, in the list's order
        selectedRef.current ??= item;
      },
    }),
    []
  );

  /**
   * Scrolls the selected item into view, once. Not from the item's own
   * effect: it runs before this list has its ref. And for anchored content
   * not before it is placed: until then nothing limits the card's height,
   * so there is nothing to scroll.
   */
  useLayoutEffect(() => {
    const scrollView = scrollRef.current;
    const item = selectedRef.current;
    if (hasShownSelected.current || !scrollView || !item) {
      return;
    }
    const isAnchored = store.config.get().presentation === 'popover';
    if (isAnchored && !position) {
      return;
    }
    hasShownSelected.current = true;
    item.measureLayout(
      scrollView.getInnerViewRef() as never,
      (_x, y, _width, height) => {
        // A row of context above the selected item
        scrollView.scrollTo({ y: Math.max(0, y - height), animated: false });
      },
      () => {}
    );
  }, [store, position]);

  if (!isScrollable) {
    return <>{children}</>;
  }

  return (
    <SelectScrollProvider value={context}>
      <PopupScrollArea ref={scrollRef}>{children}</PopupScrollArea>
    </SelectScrollProvider>
  );
}

// --------------------------------------------------

function SelectContentPopover({
  ref,
  placement = 'bottom',
  align = 'center',
  offset = DEFAULT_OFFSET,
  alignOffset = DEFAULT_ALIGN_OFFSET,
  insets: insetsProp,
  className,
  children,
  background,
  isScrollable = true,
  ...props
}: SelectContentCardProps) {
  const insets = usePopupInsets(insetsProp, DEFAULT_INSETS);

  const contentClassName = selectClassNames.content({ className });

  /**
   * Background layer rendered behind the select content. `undefined`
   * falls back to the theme-aware default; `null` removes the layer.
   */
  const backgroundElement =
    background === undefined ? <SelectContentBackground /> : background;

  return (
    <PopupAnchoredContent
      ref={ref}
      role="dialog"
      placement={placement}
      align={align}
      offset={offset}
      alignOffset={alignOffset}
      insets={insets}
      className={contentClassName}
      base={selectStyleSheet.contentContainer}
      {...props}
    >
      {backgroundElement}
      <SelectScrollArea isScrollable={isScrollable}>
        {children}
      </SelectScrollArea>
    </PopupAnchoredContent>
  );
}

// --------------------------------------------------

function SelectContentBottomSheet({
  children,
  ...props
}: SelectContentBottomSheetProps & { children?: ReactNode }) {
  const { isOpen, onOpenChange } = usePopupState();

  return (
    <PopupSheetContent isOpen={isOpen} onOpenChange={onOpenChange} {...props}>
      {children}
    </PopupSheetContent>
  );
}

// --------------------------------------------------

function SelectContentDialog({
  ref,
  className,
  classNames,
  styles,
  style,
  children,
  background,
  isScrollable = false,
  ...props
}: Omit<SelectContentCardProps, keyof PopupPositionerOptions> &
  SelectContentDialogProps) {
  const store = PopupPrimitives.usePopupStore();

  const { wrapper, content } = selectClassNames.dialogContent();

  const wrapperClassName = wrapper({ className: classNames?.wrapper });
  /** `className` styles the content, like `classNames.content` */
  const contentClassName = content({
    className: [className, classNames?.content],
  });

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
      <PopupDialogContent
        ref={ref}
        role="dialog"
        className={contentClassName}
        style={styles?.content ? [styles.content, style] : style}
        base={selectStyleSheet.contentContainer}
        aria-labelledby={`${store.nativeID}_label`}
        {...props}
      >
        {backgroundElement}
        <SelectScrollArea isScrollable={isScrollable}>
          {children}
        </SelectScrollArea>
      </PopupDialogContent>
    </View>
  );
}

// --------------------------------------------------

/**
 * The content, as the presentation set on `Select` shows it. Its own props
 * are those of the popover presentation; `dialogProps` and `bottomSheetProps`
 * hold what only the other two take.
 */
function SelectContent({
  dialogProps,
  bottomSheetProps,
  presentation: _presentation,
  ...props
}: SelectContentProps & { ref?: React.Ref<ViewRef> }) {
  const store = PopupPrimitives.usePopupStore();
  const presentation = useSignal(store.config, (config) => config.presentation);

  if (presentation === 'bottom-sheet') {
    return (
      <SelectContentBottomSheet {...bottomSheetProps}>
        {props.children}
      </SelectContentBottomSheet>
    );
  }

  if (presentation === 'dialog') {
    return (
      <SelectContentDialog {...omitPositionerProps(props)} {...dialogProps} />
    );
  }

  return <SelectContentPopover {...props} />;
}

// --------------------------------------------------

function SelectClose({
  ref,
  onPress: onPressProp,
  ...props
}: SelectCloseProps & { ref?: React.Ref<PressableRef> }) {
  const store = PopupPrimitives.usePopupStore();

  const onPress = (event: GestureResponderEvent) => {
    store.close();
    if (typeof onPressProp === 'function') {
      onPressProp(event);
    }
  };

  return <CloseButton ref={ref} onPress={onPress} {...props} />;
}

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
    const { value } = SelectPrimitives.useRootContext();
    const scroll = useSelectScroll();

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

    // The list opens with the selected item in view
    const itemRef = useRef<ViewRef | null>(null);
    const setItemRef = useMemo(() => composeRefs(ref, itemRef), [ref]);
    const registerSelected = scroll?.registerSelected;
    useLayoutEffect(() => {
      if (isSelected) {
        registerSelected?.(itemRef.current);
      }
      // Once, as the item mounts with the list
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <ItemDataContext.Provider value={dataAttributes}>
        <MotionItem
          ref={setItemRef}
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
 * @component Select - Main container that manages open/close state and
 * value selection, sets the `presentation` and provides context to child
 * components. Placement and collision handling are on `Select.Content`.
 *
 * @component Select.Trigger - Clickable element that toggles the select visibility.
 * Wraps any child element with press handlers. Carries `data-open`,
 * `data-disabled` and `data-pressed`.
 *
 * @component Select.TriggerBackground - Absolute-fill background container
 * behind the trigger's form field surface. With no children, the active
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
 * @component Select.Overlay - Optional backdrop, visual only: the select closes on
 * an outside press with or without it.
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
 * The value and the open state reach the parts through context. The presentation is
 * set on Select; Select.Content takes the popover props directly and those of the
 * other presentations in `dialogProps` and `bottomSheetProps`.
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
