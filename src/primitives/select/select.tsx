import React, { forwardRef, useEffect, useLayoutEffect } from 'react';
import {
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import {
  useAugmentedRef,
  useRelativePosition,
  useWebContentLayoutSync,
} from '../../helpers/internal/hooks';
import { Portal as PrimitivePortal } from '../portal';
import { OverlayContextReset } from '../portal/portal';
import * as Render from '../render';
import {
  ItemContext,
  StoreContext,
  useItemContext,
  useItemState,
  usePopupState,
  useRoot,
  useStore,
  useValueLabel,
} from './select.hooks';
import type {
  CloseProps,
  CloseRef,
  ContentRef,
  DialogContentProps,
  GroupLabelProps,
  GroupLabelRef,
  GroupProps,
  GroupRef,
  ItemIndicatorProps,
  ItemIndicatorRef,
  ItemLabelProps,
  ItemLabelRef,
  ItemProps,
  ItemRef,
  OverlayProps,
  OverlayRef,
  PopoverContentProps,
  PortalProps,
  RootProps,
  SelectionMode,
  TriggerIndicatorProps,
  TriggerIndicatorRef,
  TriggerProps,
  TriggerRef,
  ValueProps,
  ValueRef,
} from './select.types';

function Root<M extends SelectionMode = 'single'>(props: RootProps<M>) {
  const { store, viewRef, viewProps } = useRoot(props);
  const Component = viewProps.render ? Render.View : View;

  return (
    <StoreContext.Provider value={store}>
      <Component ref={viewRef} {...viewProps} />
    </StoreContext.Provider>
  );
}

// --------------------------------------------------

const Trigger = forwardRef<TriggerRef, TriggerProps>(
  (
    {
      onPress: onPressProp,
      onLayout: onLayoutProp,
      isDisabled = false,
      ...props
    },
    ref
  ) => {
    const {
      onOpenChange,
      isOpen,
      isDisabled: isDisabledRoot,
      setTriggerPosition,
      setContentLayout,
      isDefaultOpen,
      triggerPosition,
      presentation,
    } = usePopupState();

    const isDisabledValue = isDisabled || isDisabledRoot;
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();

    const augmentedRef = useAugmentedRef({
      ref,
      methods: {
        open: () => {
          onOpenChange(true);
          augmentedRef.current?.measure(
            (_x, _y, width, height, pageX, pageY) => {
              setTriggerPosition({ width, pageX, pageY: pageY, height });
            }
          );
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

    // Open popover on mount if isDefaultOpen is true or isOpen is true initially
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
      if (isDisabledValue) return;
      augmentedRef.current?.measure((_x, _y, width, height, pageX, pageY) => {
        setTriggerPosition({ width, pageX, pageY: pageY, height });
      });
      onOpenChange(!isOpen);
      onPressProp?.(ev);
    }

    function onLayout(event: LayoutChangeEvent) {
      augmentedRef.current?.measure((_x, _y, width, height, pageX, pageY) => {
        setTriggerPosition({ width, pageX, pageY: pageY, height });
        if (isDefaultOpen) {
          onOpenChange(true);
        }
      });
      onLayoutProp?.(event);
    }

    const Component = props.render ? Render.Pressable : Pressable;

    return (
      <Component
        ref={augmentedRef}
        aria-disabled={isDisabledValue}
        role="combobox"
        onPress={onPress}
        disabled={isDisabledValue}
        onLayout={onLayout}
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const Value = React.forwardRef<ValueRef, ValueProps>(
  ({ placeholder, ...props }, ref) => {
    const label = useValueLabel();
    return (
      <Text ref={ref} {...props}>
        {label ?? placeholder}
      </Text>
    );
  }
);

// --------------------------------------------------

const TriggerIndicator = forwardRef<TriggerIndicatorRef, TriggerIndicatorProps>(
  (props, ref) => {
    return <View ref={ref} role="presentation" aria-hidden={true} {...props} />;
  }
);

// --------------------------------------------------

/**
 * Renders the overlay through the portal. The React tree stays here, so this
 * component's context (and any provider above it) reaches the content.
 */
function Portal({ forceMount, hostName, inPlace, children }: PortalProps) {
  const value = usePopupState();

  // A bottom sheet presents natively above everything and already has this
  // component's context, so it needs no portal: render it in place, without
  // the call site's list and scroll-view context.
  if (value.presentation === 'bottom-sheet') {
    return <OverlayContextReset>{children}</OverlayContextReset>;
  }
  const isDialog = value.presentation === 'dialog';

  // Popover presentation needs the trigger position; dialog does not.
  if (!value.triggerPosition && !isDialog) {
    return null;
  }

  if (!forceMount && !value.isOpen) {
    return null;
  }

  return (
    <PrimitivePortal
      hostName={hostName}
      inPlace={inPlace}
      name={`${value.nativeID}_portal`}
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
      usePopupState();

    function onPress(ev: GestureResponderEvent) {
      if (closeOnPress) {
        setTriggerPosition(null);
        setContentLayout(null);
        onOpenChange(false);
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
const PopoverContent = forwardRef<ContentRef, PopoverContentProps>(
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
    } = usePopupState();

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

    const flatStyle = StyleSheet.flatten([positionStyle, widthStyle, style]);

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
        role="dialog"
        nativeID={nativeID}
        aria-modal={true}
        style={flatStyle}
        onLayout={onLayout}
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const DialogContent = forwardRef<ContentRef, DialogContentProps>(
  ({ forceMount, ...props }, ref) => {
    const { isOpen, nativeID, onOpenChange } = usePopupState();

    useEffect(() => {
      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          onOpenChange(false);
          return true;
        }
      );

      return () => {
        backHandler.remove();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!forceMount) {
      if (!isOpen) {
        return null;
      }
    }

    const Component = props.render ? Render.View : View;

    return (
      <Component
        ref={ref}
        role="dialog"
        nativeID={nativeID}
        aria-labelledby={`${nativeID}_label`}
        aria-describedby={`${nativeID}_desc`}
        aria-modal={true}
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const Close = forwardRef<CloseRef, CloseProps>(
  ({ onPress: onPressProp, disabled = false, ...props }, ref) => {
    const { onOpenChange, setContentLayout, setTriggerPosition } =
      usePopupState();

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

type ItemViewProps = Omit<ItemProps, 'value' | 'label' | 'disabled'> & {
  state: ReturnType<typeof useItemState>;
  ref?: React.Ref<ItemRef>;
};

function ItemView({
  state,
  onPress: onPressProp,
  closeOnPress,
  ...props
}: ItemViewProps) {
  const { select } = useStore();
  const { itemValue, label, isDisabled, isSelected } = state;

  function onPress(event: GestureResponderEvent) {
    if (isDisabled) return;

    select({ value: itemValue, label }, closeOnPress);
    onPressProp?.(event);
  }

  const Component = props.render ? Render.Pressable : Pressable;

  return (
    <ItemContext.Provider value={state}>
      <Component
        role="option"
        onPress={onPress}
        disabled={isDisabled}
        aria-checked={isSelected}
        aria-valuetext={label}
        aria-disabled={isDisabled}
        accessibilityState={{ disabled: isDisabled, checked: isSelected }}
        {...props}
      />
    </ItemContext.Provider>
  );
}

function Item({
  value,
  label,
  disabled,
  ...props
}: ItemProps & { ref?: React.Ref<ItemRef> }) {
  const state = useItemState({ value, label, disabled });
  return <ItemView state={state} {...props} />;
}

// --------------------------------------------------

const ItemLabel = React.forwardRef<ItemLabelRef, ItemLabelProps>(
  (props, ref) => {
    const { label } = useItemContext();

    return (
      <Text ref={ref} {...props}>
        {label}
      </Text>
    );
  }
);

// --------------------------------------------------

const ItemIndicator = React.forwardRef<ItemIndicatorRef, ItemIndicatorProps>(
  ({ forceMount, ...props }, ref) => {
    const { isSelected } = useItemContext();

    if (!forceMount && !isSelected) return null;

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

const Group = React.forwardRef<GroupRef, GroupProps>((props, ref) => {
  const Component = props.render ? Render.View : View;

  return <Component ref={ref} role="group" {...props} />;
});

// --------------------------------------------------

const GroupLabel = React.forwardRef<GroupLabelRef, GroupLabelProps>(
  (props, ref) => {
    return <Text ref={ref} {...props} />;
  }
);

// --------------------------------------------------

Root.displayName = 'HeroUINative.Primitive.Select.Root';
Trigger.displayName = 'HeroUINative.Primitive.Select.Trigger';
TriggerIndicator.displayName = 'HeroUINative.Primitive.Select.TriggerIndicator';
Value.displayName = 'HeroUINative.Primitive.Select.Value';
Overlay.displayName = 'HeroUINative.Primitive.Select.Overlay';
PopoverContent.displayName = 'HeroUINative.Primitive.Select.PopoverContent';
DialogContent.displayName = 'HeroUINative.Primitive.Select.DialogContent';
Close.displayName = 'HeroUINative.Primitive.Select.Close';
Item.displayName = 'HeroUINative.Primitive.Select.Item';
ItemLabel.displayName = 'HeroUINative.Primitive.Select.ItemLabel';
ItemIndicator.displayName = 'HeroUINative.Primitive.Select.ItemIndicator';
Group.displayName = 'HeroUINative.Primitive.Select.Group';
GroupLabel.displayName = 'HeroUINative.Primitive.Select.GroupLabel';

export {
  Close,
  DialogContent,
  Group,
  GroupLabel,
  Item,
  ItemIndicator,
  ItemLabel,
  ItemView,
  Overlay,
  PopoverContent,
  Portal,
  Root,
  Trigger,
  TriggerIndicator,
  Value,
};
