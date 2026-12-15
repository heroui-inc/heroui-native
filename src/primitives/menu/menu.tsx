import React, {
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import {
  BackHandler,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type LayoutRectangle,
} from 'react-native';
import {
  useAugmentedRef,
  useControllableState,
  useRelativePosition,
  useWebContentLayoutSync,
  type LayoutPosition,
} from '../../helpers/internal/hooks';
import { Portal as PrimitivePortal } from '../portal';
import { OverlayContextReset } from '../portal/portal';
import * as Render from '../render';
import {
  ItemContext,
  StoreContext,
  useItemContext,
  useItemState,
  useRoot,
} from './menu.hooks';
import type {
  CloseProps,
  CloseRef,
  ContentProps,
  ContentRef,
  GroupProps,
  IRootContext,
  ItemDescriptionProps,
  ItemDescriptionRef,
  ItemIndicatorProps,
  ItemIndicatorRef,
  ItemProps,
  ItemRef,
  ItemTitleProps,
  ItemTitleRef,
  LabelProps,
  LabelRef,
  OverlayProps,
  OverlayRef,
  PortalProps,
  RootProps,
  RootRef,
  TriggerProps,
  TriggerRef,
} from './menu.types';

const RootContext = React.createContext<IRootContext | null>(null);

const useRootContext = () => {
  const context = useContext(RootContext);
  if (!context) {
    throw new Error(
      'Menu compound components cannot be rendered outside the Menu component'
    );
  }
  return context;
};

const Root = forwardRef<RootRef, RootProps>(
  (
    {
      isOpen: isOpenProp,
      isDefaultOpen,
      onOpenChange: onOpenChangeProp,
      isDisabled,
      presentation = 'popover',
      ...viewProps
    },
    ref
  ) => {
    const [isOpen = false, onOpenChange] = useControllableState({
      prop: isOpenProp,
      defaultProp: isDefaultOpen,
      onChange: onOpenChangeProp,
    });
    const [triggerPosition, setTriggerPosition] =
      useState<LayoutPosition | null>(null);
    const [contentLayout, setContentLayout] = useState<LayoutRectangle | null>(
      null
    );
    const [openSubMenuId, setOpenSubMenuId] = useState<string | null>(null);
    const isSubMenuOpen = openSubMenuId !== null;

    const openSubMenu = useCallback((id: string) => {
      setOpenSubMenuId(id);
    }, []);

    const closeSubMenu = useCallback((id: string) => {
      setOpenSubMenuId((prev) => (prev === id ? null : prev));
    }, []);

    const nativeID = useId();

    const context = useMemo(
      () => ({
        isOpen,
        onOpenChange,
        isDisabled,
        contentLayout,
        nativeID,
        setContentLayout,
        setTriggerPosition,
        triggerPosition,
        isDefaultOpen,
        presentation,
        isSubMenuOpen,
        openSubMenuId,
        openSubMenu,
        closeSubMenu,
      }),
      [
        isOpen,
        onOpenChange,
        isDisabled,
        contentLayout,
        nativeID,
        triggerPosition,
        isDefaultOpen,
        presentation,
        isSubMenuOpen,
        openSubMenuId,
        openSubMenu,
        closeSubMenu,
      ]
    );

    const Component = viewProps.render ? Render.View : View;
    return (
      <RootContext.Provider value={context}>
        <Component ref={ref} {...viewProps} />
      </RootContext.Provider>
    );
  }
);

// --------------------------------------------------

const Trigger = forwardRef<TriggerRef, TriggerProps>(
  ({ onPress: onPressProp, isDisabled, ...props }, ref) => {
    const {
      onOpenChange,
      isOpen,
      isDisabled: isDisabledRoot,
      setTriggerPosition,
      setContentLayout,
      isDefaultOpen,
      triggerPosition,
      presentation,
    } = useRootContext();

    const { width: windowWidth, height: windowHeight } = useWindowDimensions();

    // The root disables every trigger; a trigger can only add to it
    const isDisabledValue = Boolean(isDisabled || isDisabledRoot);

    const augmentedRef = useAugmentedRef({
      ref,
      methods: {
        open: () => {
          augmentedRef.current?.measure(
            (_x, _y, width, height, pageX, pageY) => {
              setTriggerPosition({ width, pageX, pageY: pageY, height });
            }
          );
          onOpenChange(true);
        },
        close: () => {
          onOpenChange(false);
          setTriggerPosition(null);
          setContentLayout(null);
        },
      },
      deps: [isOpen],
    });

    // A centered ancestor can move without changing the trigger's local layout.
    useLayoutEffect(() => {
      if (!isOpen || presentation !== 'popover') return;
      augmentedRef.current?.measure((_x, _y, width, height, pageX, pageY) => {
        setTriggerPosition({ width, height, pageX, pageY });
      });
    }, [
      isOpen,
      presentation,
      windowWidth,
      windowHeight,
      augmentedRef,
      setTriggerPosition,
    ]);

    // Open menu on mount if isDefaultOpen is true
    useEffect(() => {
      if ((isDefaultOpen || isOpen) && !triggerPosition) {
        // Use setTimeout to ensure the component is mounted and can be measured
        const timeoutId = setTimeout(() => {
          augmentedRef.current?.measure(
            (_x, _y, width, height, pageX, pageY) => {
              setTriggerPosition({ width, pageX, pageY: pageY, height });
              if (isDefaultOpen) {
                onOpenChange(true);
              }
            }
          );
        }, 0);
        return () => clearTimeout(timeoutId);
      }
      return undefined;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    function onPress(ev: GestureResponderEvent) {
      augmentedRef.current?.measure((_x, _y, width, height, pageX, pageY) => {
        setTriggerPosition({ width, pageX, pageY, height });
      });
      onOpenChange(!isOpen);
      onPressProp?.(ev);
    }

    const Component = props.render ? Render.Pressable : Pressable;

    return (
      <Component
        ref={augmentedRef}
        aria-disabled={isDisabledValue}
        role="button"
        onPress={onPress}
        disabled={isDisabledValue}
        {...props}
      />
    );
  }
);

// --------------------------------------------------

/**
 * Renders the overlay through the portal. The React tree stays here, so this
 * component's context (and any provider above it) reaches the content.
 */
function Portal({ forceMount, hostName, inPlace, children }: PortalProps) {
  const value = useRootContext();

  // A bottom sheet presents natively above everything and already has this
  // component's context, so it needs no portal: render it in place, without
  // the call site's list and scroll-view context.
  if (value.presentation === 'bottom-sheet') {
    return <OverlayContextReset>{children}</OverlayContextReset>;
  }

  if (!value.triggerPosition) {
    return null;
  }

  if (!forceMount && !value.isOpen) {
    return null;
  }

  return (
    <PrimitivePortal
      hostName={hostName}
      inPlace={inPlace}
      name={`${value.nativeID}_menu_portal`}
    >
      {children}
    </PrimitivePortal>
  );
}

// --------------------------------------------------

const Overlay = forwardRef<OverlayRef, OverlayProps>(
  (
    { forceMount, onPress: OnPressProp, closeOnPress = true, ...props },
    ref
  ) => {
    const { isOpen, onOpenChange, setTriggerPosition, setContentLayout } =
      useRootContext();

    function onPress(ev: GestureResponderEvent) {
      if (closeOnPress) {
        onOpenChange(false);
        setTriggerPosition(null);
        setContentLayout(null);
      }
      OnPressProp?.(ev);
    }

    if (!forceMount) {
      if (!isOpen) {
        return null;
      }
    }

    const Component = props.render ? Render.Pressable : Pressable;

    return <Component ref={ref} onPress={onPress} {...props} />;
  }
);

// --------------------------------------------------

/**
 * @info `position`, `top`, `left`, and `maxWidth` style properties are controlled internally. Opt out of this behavior by setting `disablePositioningStyle` to `true`.
 */
const Content = forwardRef<ContentRef, ContentProps>(
  (
    {
      forceMount,
      align = 'start',
      placement = 'bottom',
      offset = 0,
      alignOffset = 0,
      avoidCollisions = true,
      onLayout: onLayoutProp,
      insets,
      style,
      disablePositioningStyle,
      width = 'content-fit',
      ...props
    },
    ref
  ) => {
    const {
      isOpen,
      onOpenChange,
      contentLayout,
      nativeID,
      setContentLayout,
      setTriggerPosition,
      triggerPosition,
    } = useRootContext();

    useEffect(() => {
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          onOpenChange(false);
          setTriggerPosition(null);
          setContentLayout(null);
          return true;
        }
      );

      return () => {
        setContentLayout(null);
        backHandler.remove();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const positionStyle = useRelativePosition({
      align,
      avoidCollisions,
      triggerPosition,
      contentLayout,
      alignOffset,
      insets,
      offset,
      placement,
      disablePositioningStyle,
    });

    const contentRef = useWebContentLayoutSync({
      ref,
      positionStyle,
      contentLayout,
      setContentLayout,
    });

    // Calculate content width based on width prop
    const widthStyle: { width?: number | `${number}%` } = {};
    if (width === 'trigger' && triggerPosition) {
      widthStyle.width = triggerPosition.width;
    } else if (width === 'full') {
      widthStyle.width = '100%';
    } else if (typeof width === 'number') {
      widthStyle.width = width;
    }
    // 'content-fit' is default - no explicit width set

    function onLayout(event: LayoutChangeEvent) {
      setContentLayout(event.nativeEvent.layout);
      onLayoutProp?.(event);
    }

    if (!forceMount) {
      if (!isOpen) {
        return null;
      }
    }

    const Component = props.render ? Render.View : View;

    return (
      <Component
        ref={contentRef}
        role="menu"
        nativeID={nativeID}
        aria-modal={true}
        style={[positionStyle, widthStyle, style]}
        onLayout={onLayout}
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const Close = forwardRef<CloseRef, CloseProps>(
  ({ onPress: onPressProp, disabled = false, ...props }, ref) => {
    const { onOpenChange, setContentLayout, setTriggerPosition } =
      useRootContext();

    function onPress(ev: GestureResponderEvent) {
      if (disabled) return;
      onOpenChange(false);
      setTriggerPosition(null);
      setContentLayout(null);
      onPressProp?.(ev);
    }

    const Component = props.render ? Render.Pressable : Pressable;

    return (
      <Component
        ref={ref}
        aria-disabled={disabled ?? undefined}
        role="button"
        onPress={onPress}
        disabled={disabled ?? undefined}
        {...props}
      />
    );
  }
);

// --------------------------------------------------
// Group
// --------------------------------------------------

const Group = (props: GroupProps) => {
  const { store, viewRef, viewProps } = useRoot(props);
  const Component = viewProps.render ? Render.View : View;

  return (
    <StoreContext.Provider value={store}>
      <Component ref={viewRef} role="group" {...viewProps} />
    </StoreContext.Provider>
  );
};

// --------------------------------------------------
// Item
// --------------------------------------------------

type ItemViewProps = Omit<
  ItemProps,
  'value' | 'isDisabled' | 'isSelected' | 'variant' | 'ref'
> & {
  ref?: React.ForwardedRef<ItemRef>;
  state: ReturnType<typeof useItemState>;
};

const ItemView = ({
  state,
  onPress: onPressProp,
  onSelectedChange,
  shouldCloseOnSelect = state.shouldCloseOnSelect,
  ...props
}: ItemViewProps) => {
  const { onOpenChange, setTriggerPosition, setContentLayout } =
    useRootContext();
  const { item, toggle } = state;
  const { value, isDisabled, isSelected } = item;
  const isCheckable =
    state.isCheckable || (!toggle && onSelectedChange !== undefined);

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;

    if (toggle && value !== undefined) {
      if (!toggle(value)) return;
    } else {
      onSelectedChange?.(!isSelected);
    }

    onPressProp?.(event);

    if (shouldCloseOnSelect) {
      onOpenChange(false);
      setTriggerPosition(null);
      setContentLayout(null);
    }
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <ItemContext.Provider value={item}>
      <Component
        role="menuitem"
        aria-checked={isCheckable ? isSelected : undefined}
        aria-disabled={isDisabled}
        disabled={isDisabled}
        accessibilityState={{
          disabled: isDisabled,
          ...(isCheckable ? { checked: isSelected } : {}),
        }}
        onPress={onPress}
        {...props}
      />
    </ItemContext.Provider>
  );
};

const Item = ({
  value,
  isDisabled,
  isSelected,
  variant,
  ...props
}: ItemProps) => {
  const state = useItemState({ value, isDisabled, isSelected, variant });

  return <ItemView state={state} {...props} />;
};

// --------------------------------------------------
// ItemTitle
// --------------------------------------------------

const ItemTitle = forwardRef<ItemTitleRef, ItemTitleProps>((props, ref) => {
  useItemContext();

  return <Text ref={ref} {...props} />;
});

// --------------------------------------------------
// ItemDescription
// --------------------------------------------------

const ItemDescription = forwardRef<ItemDescriptionRef, ItemDescriptionProps>(
  (props, ref) => {
    useItemContext();

    return <Text ref={ref} {...props} />;
  }
);

// --------------------------------------------------
// ItemIndicator
// --------------------------------------------------

const ItemIndicator = forwardRef<ItemIndicatorRef, ItemIndicatorProps>(
  ({ forceMount, ...props }, ref) => {
    const { isSelected } = useItemContext();

    if (!forceMount && !isSelected) {
      return null;
    }

    return (
      <View
        ref={ref}
        role="presentation"
        aria-hidden={!isSelected}
        {...props}
      />
    );
  }
);

// --------------------------------------------------
// Label
// --------------------------------------------------

const Label = forwardRef<LabelRef, LabelProps>((props, ref) => {
  return <Text ref={ref} accessibilityRole="header" {...props} />;
});

// --------------------------------------------------

Root.displayName = 'HeroUINative.Menu.Root';
Trigger.displayName = 'HeroUINative.Menu.Trigger';
Overlay.displayName = 'HeroUINative.Menu.Overlay';
Content.displayName = 'HeroUINative.Menu.Content';
Close.displayName = 'HeroUINative.Menu.Close';
Group.displayName = 'HeroUINative.Menu.Group';
Item.displayName = 'HeroUINative.Menu.Item';
ItemTitle.displayName = 'HeroUINative.Menu.ItemTitle';
ItemDescription.displayName = 'HeroUINative.Menu.ItemDescription';
ItemIndicator.displayName = 'HeroUINative.Menu.ItemIndicator';
Label.displayName = 'HeroUINative.Menu.Label';

export {
  Close,
  Content,
  Group,
  Item,
  ItemDescription,
  ItemIndicator,
  ItemTitle,
  ItemView,
  Label,
  Overlay,
  Portal,
  Root,
  Trigger,
  useRootContext,
};
