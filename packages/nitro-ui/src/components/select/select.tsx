import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { AnimationCurve, Image, View, type ViewRef } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import check from '../../assets/check.svg';
import chevronDown from '../../assets/chevron-down.svg';
import { HeroText } from '../../helpers/internal/components';
import { useThemeShadow, toNativeSpring, useMergedRef } from '../../helpers/internal/hooks';
import { Render } from '../../primitives';
import Popover, { PopupClassNamesContext, usePopover } from '../popover/popover';
import {
  DEFAULT_ICON_SIZE,
  DEFAULT_OFFSET,
  DEFAULT_ROTATION,
  DIALOG_ENTER_DURATION,
  DIALOG_EXIT_DURATION,
  DIALOG_HIDDEN_SCALE,
  DISPLAY_NAME,
  INDICATOR_SPRING_CONFIG,
} from './select.constants';
import { selectClassNames } from './select.styles';
import type {
  SelectCloseProps,
  SelectContentDialogProps,
  SelectContentProps,
  SelectContextValue,
  SelectItemContextValue,
  SelectItemDescriptionProps,
  SelectItemIndicatorProps,
  SelectItemLabelProps,
  SelectItemProps,
  SelectListLabelProps,
  SelectOption,
  SelectOverlayProps,
  SelectPortalProps,
  SelectRootProps,
  SelectTriggerIndicatorProps,
  SelectTriggerProps,
  SelectValueProps,
  SelectionMode,
} from './select.types';
import { formatSelectedLabels, toOptions } from './select.utils';

const SelectContext = createContext<SelectContextValue | undefined>(undefined);

/** The enclosing Select's value and open state. Throws outside one. */
export function useSelect() {
  const context = useContext(SelectContext);
  if (!context) throw new Error('Select compound components must be rendered inside Select');
  return { ...usePopover(), ...context };
}

const SelectItemContext = createContext<SelectItemContextValue | undefined>(undefined);

/** The enclosing Select.Item's state. Throws outside one. */
export function useSelectItem() {
  const context = useContext(SelectItemContext);
  if (!context) throw new Error('Select.Item parts must be rendered inside Select.Item');
  return context;
}

/** A Popover with `select__*` classes that holds the selected option(s). */
function SelectRoot<M extends SelectionMode = 'single'>({
  children,
  value: controlledValue,
  defaultValue,
  onValueChange,
  selectionMode = 'single' as M,
  isOpen,
  isDefaultOpen,
  onOpenChange,
  isDisabled = false,
  presentation = 'popover',
  render,
  ...rest
}: SelectRootProps<M>) {
  const [uncontrolledValue, setUncontrolledValue] = useState<SelectOption | SelectOption[]>(
    defaultValue ?? (selectionMode === 'multiple' ? [] : undefined)
  );
  const value = controlledValue !== undefined ? controlledValue : uncontrolledValue;

  return (
    <Popover isOpen={isOpen} isDefaultOpen={isDefaultOpen} onOpenChange={onOpenChange}>
      <PopupClassNamesContext.Provider value={selectClassNames}>
        <SelectContext.Provider
          value={{
            value,
            onValueChange: (next) => {
              setUncontrolledValue(next);
              (onValueChange as ((value: SelectOption | SelectOption[]) => void) | undefined)?.(next);
            },
            selectionMode,
            isDisabled,
            presentation,
          }}
        >
          <Render.View render={render} renderState={{ isDisabled }} {...rest}>
            {children}
          </Render.View>
        </SelectContext.Provider>
      </PopupClassNamesContext.Provider>
    </Popover>
  );
}

// --------------------------------------------------

/** Opens the select. The default variant is a field; `unstyled` with `render` puts it on e.g. a Button. */
function SelectTrigger({ variant = 'default', isDisabled: isDisabledProp, className, style, ...rest }: SelectTriggerProps) {
  const { isDisabled: isSelectDisabled } = useSelect();
  const isDisabled = isDisabledProp || isSelectDisabled;

  const fieldShadow = useThemeShadow('field');

  return (
    <Popover.Trigger
      isDisabled={isDisabled}
      className={selectClassNames.trigger({ variant, isDisabled, className })}
      style={{
        cornerCurve: 'continuous',
        boxShadow: variant === 'default' ? fieldShadow : undefined,
        ...style,
      }}
      {...rest}
    />
  );
}

/** The selected label(s), or the placeholder. */
function SelectValue({ className, placeholder, ...rest }: SelectValueProps) {
  const { value, selectionMode } = useSelect();
  const labels = toOptions(value)
    .map((option) => option?.label)
    .filter((label): label is string => typeof label === 'string');
  const text = selectionMode === 'multiple' ? formatSelectedLabels(labels) : labels[0];
  return (
    <HeroText className={selectClassNames.value({ isSelected: text !== undefined, className })} {...rest}>
      {text ?? placeholder}
    </HeroText>
  );
}

/** A chevron that turns over while the select is open. */
function SelectTriggerIndicator({ ref, children, className, iconProps, animation, ...rest }: SelectTriggerIndicatorProps) {
  const { isOpen } = useSelect();
  const indicator = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(indicator, ref);
  const foreground = useCSSVariable('--color-foreground');

  const isAnimated = animation !== false && animation !== 'disabled';
  const config = typeof animation === 'object' ? animation.rotation : undefined;
  const [closed, open] = config?.value ?? DEFAULT_ROTATION;
  const spring = toNativeSpring({ ...INDICATOR_SPRING_CONFIG, ...config?.springConfig });
  const rotation = isOpen ? open : closed;

  const isPlaced = useRef(false);
  useLayoutEffect(() => {
    const view = indicator.current;
    if (!view || children) return;
    if (!isPlaced.current || !isAnimated) {
      isPlaced.current = true;
      view.setRotation(rotation);
      return;
    }
    view.animateSpring(spring.duration, spring.dampingRatio, () => view.setRotation(rotation)).startAnimation();
  }, [rotation, isAnimated, children, spring.duration, spring.dampingRatio]);

  const size = iconProps?.size ?? DEFAULT_ICON_SIZE;
  const tintColor = iconProps?.color ?? (typeof foreground === 'string' ? foreground : undefined);

  return (
    <View ref={mergedRef} className={selectClassNames.triggerIndicator({ className })} {...rest}>
      {children ?? (
        <Image image={chevronDown} resizeMode="contain" layout={{ width: size, height: size }} style={{ tintColor }} />
      )}
    </View>
  );
}

// --------------------------------------------------

/** In the `dialog` presentation the portal also centers the content (heroui-native's dialog wrapper). */
function SelectPortal({ className, ...rest }: SelectPortalProps) {
  const { presentation } = useSelect();
  const { wrapper } = selectClassNames.dialogContent();
  return <Popover.Portal className={presentation === 'dialog' ? wrapper({ className }) : className} {...rest} />;
}

function SelectOverlay(props: SelectOverlayProps) {
  return <Popover.Overlay {...props} />;
}

function SelectClose(props: SelectCloseProps) {
  return <Popover.Close {...props} />;
}

/** `popover` (Popover.Content next to the trigger) or `dialog` (centered). */
function SelectContent(props: SelectContentProps) {
  const { presentation } = useSelect();
  if (__DEV__ && (props.presentation ?? 'popover') !== presentation) {
    throw new Error(
      `Select.Content presentation ("${props.presentation ?? 'popover'}") must match Select's ("${presentation}").`
    );
  }
  if (props.presentation === 'dialog') return <SelectContentDialog {...props} />;
  const { presentation: _presentation, offset = DEFAULT_OFFSET, ...rest } = props;
  return <Popover.Content offset={offset} {...rest} />;
}

function SelectContentDialog({
  presentation: _presentation,
  children,
  className,
  style,
  animation,
  render,
  ...rest
}: SelectContentDialogProps) {
  const { isOpen, onExitComplete } = useSelect();
  const overlayShadow = useThemeShadow('overlay');

  const panel = useRef<ViewRef>(null);
  const isAnimated = animation !== false && animation !== 'disabled';
  const { content } = selectClassNames.dialogContent();

  useLayoutEffect(() => {
    const view = panel.current;
    if (!view) return;
    if (!isAnimated) {
      if (!isOpen) onExitComplete();
      return;
    }
    if (isOpen) {
      view.opacity = 0;
      view.setScale(DIALOG_HIDDEN_SCALE, DIALOG_HIDDEN_SCALE, 1);
      view
        .animate(DIALOG_ENTER_DURATION, AnimationCurve.EaseOut, () => {
          view.opacity = 1;
          view.setScale(1, 1, 1);
        })
        .startAnimation();
      return;
    }
    const exit = view.animate(DIALOG_EXIT_DURATION, AnimationCurve.EaseIn, () => {
      view.opacity = 0;
      view.setScale(DIALOG_HIDDEN_SCALE, DIALOG_HIDDEN_SCALE, 1);
    });
    exit.addCompletion(onExitComplete);
    exit.startAnimation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <Render.View
      ref={panel}
      render={render}
      renderState={{ isOpen }}
      className={content({ className })}
      style={{ cornerCurve: 'continuous', boxShadow: overlayShadow, ...style }}
      isUserInteractionEnabled={isOpen}
      {...rest}
    >
      {children}
    </Render.View>
  );
}

// --------------------------------------------------

function SelectListLabel({ className, ...rest }: SelectListLabelProps) {
  return <HeroText className={selectClassNames.listLabel({ className })} {...rest} />;
}

/** An option. Pressing selects it (toggles in `multiple` mode) and, in `single` mode, closes. */
function SelectItem({
  ref,
  value: itemValue,
  label,
  children,
  className,
  isDisabled = false,
  closeOnPress,
  onPress,
  render,
  ...rest
}: SelectItemProps) {
  const { value, onValueChange, selectionMode, onOpenChange } = useSelect();
  const selected = toOptions(value);
  const isSelected = selected.some((option) => option?.value === itemValue);

  const handlePress = () => {
    if (selectionMode === 'multiple') {
      onValueChange(
        isSelected ? selected.filter((option) => option?.value !== itemValue) : [...selected, { value: itemValue, label }]
      );
    } else {
      onValueChange({ value: itemValue, label });
    }
    if (closeOnPress ?? selectionMode === 'single') onOpenChange(false);
    onPress?.();
  };

  const content =
    typeof children === 'function'
      ? children({ isSelected, isDisabled, value: itemValue })
      : (children ?? (
          <>
            <SelectItemLabel />
            <SelectItemIndicator />
          </>
        ));

  return (
    <SelectItemContext.Provider value={{ value: itemValue, label, isSelected, isDisabled }}>
      <Render.Pressable
        ref={ref}
        render={render}
        renderState={{ isSelected, isDisabled }}
        className={selectClassNames.item({ isDisabled, className })}
        isDisabled={isDisabled}
        pressScale={false}
        onPress={handlePress}
        {...rest}
      >
        {content}
      </Render.Pressable>
    </SelectItemContext.Provider>
  );
}

function SelectItemLabel({ className, ...rest }: SelectItemLabelProps) {
  const { label } = useSelectItem();
  return (
    <HeroText className={selectClassNames.itemLabel({ className })} {...rest}>
      {label}
    </HeroText>
  );
}

function SelectItemDescription({ className, ...rest }: SelectItemDescriptionProps) {
  return <HeroText className={selectClassNames.itemDescription({ className })} {...rest} />;
}

/** A checkmark shown while the item is selected. */
function SelectItemIndicator({ className, children, iconProps, ...rest }: SelectItemIndicatorProps) {
  const { isSelected } = useSelectItem();
  const accent = useCSSVariable('--color-accent-soft-foreground');
  if (!isSelected) return null;
  const size = iconProps?.size ?? DEFAULT_ICON_SIZE;
  const tintColor = iconProps?.color ?? (typeof accent === 'string' ? accent : undefined);
  return (
    <View className={selectClassNames.itemIndicator({ className })} {...rest}>
      {children ?? (
        <Image image={check} resizeMode="contain" layout={{ width: size, height: size }} style={{ tintColor }} />
      )}
    </View>
  );
}

// --------------------------------------------------

SelectRoot.displayName = DISPLAY_NAME.ROOT;
SelectTrigger.displayName = DISPLAY_NAME.TRIGGER;
SelectValue.displayName = DISPLAY_NAME.VALUE;
SelectTriggerIndicator.displayName = DISPLAY_NAME.TRIGGER_INDICATOR;
SelectPortal.displayName = DISPLAY_NAME.PORTAL;
SelectOverlay.displayName = DISPLAY_NAME.OVERLAY;
SelectContent.displayName = DISPLAY_NAME.CONTENT;
SelectClose.displayName = DISPLAY_NAME.CLOSE;
SelectListLabel.displayName = DISPLAY_NAME.LIST_LABEL;
SelectItem.displayName = DISPLAY_NAME.ITEM;
SelectItemLabel.displayName = DISPLAY_NAME.ITEM_LABEL;
SelectItemDescription.displayName = DISPLAY_NAME.ITEM_DESCRIPTION;
SelectItemIndicator.displayName = DISPLAY_NAME.ITEM_INDICATOR;

/**
 * Compound Select component: pick one or more options from a popover or a centered dialog.
 *
 * @component Select - Value (`value` / `defaultValue` / `onValueChange`, `selectionMode`) and open state.
 * @component Select.Trigger - Opens the select; a field by default, `unstyled` + `render` for a Button.
 * @component Select.Value - The selected label(s) or the placeholder.
 * @component Select.TriggerIndicator - A chevron that turns while open.
 * @component Select.Portal - The full-window layer above the app. Android Back closes the select.
 * @component Select.Overlay - The layer behind the content that closes the select.
 * @component Select.Content - The options panel: `popover` next to the trigger or a centered `dialog`.
 * @component Select.Close - A CloseButton that closes the select.
 * @component Select.ListLabel - A heading above the options.
 * @component Select.Item - An option (`value`, `label`).
 * @component Select.ItemLabel - The item's label.
 * @component Select.ItemDescription - Secondary text for an item.
 * @component Select.ItemIndicator - A checkmark shown while the item is selected.
 */
const Select = Object.assign(SelectRoot, {
  Trigger: SelectTrigger,
  Value: SelectValue,
  TriggerIndicator: SelectTriggerIndicator,
  Portal: SelectPortal,
  Overlay: SelectOverlay,
  Content: SelectContent,
  Close: SelectClose,
  ListLabel: SelectListLabel,
  Item: SelectItem,
  ItemLabel: SelectItemLabel,
  ItemDescription: SelectItemDescription,
  ItemIndicator: SelectItemIndicator,
});

export default Select;
