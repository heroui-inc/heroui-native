import { Children, createContext, useContext, useMemo, useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import { CloseIcon } from '../../helpers/internal/components';
import { FormFieldContext } from '../../helpers/internal/contexts';
import { Render } from '../../primitives';
import { DISPLAY_NAME } from './tag-group.constants';
import { tagGroupClassNames } from './tag-group.styles';
import type {
  TagGroupContextValue,
  TagGroupItemBackgroundProps,
  TagGroupItemContextValue,
  TagGroupItemLabelProps,
  TagGroupItemProps,
  TagGroupItemRemoveButtonProps,
  TagGroupListProps,
  TagGroupProps,
  TagKey,
  TagRenderProps,
} from './tag-group.types';

const TagGroupContext = createContext<TagGroupContextValue | undefined>(undefined);
const TagGroupItemContext = createContext<TagGroupItemContextValue | undefined>(undefined);

/** The enclosing TagGroup's state. Throws outside one. */
export function useTagGroup() {
  const context = useContext(TagGroupContext);
  if (context === undefined) throw new Error('TagGroup compound components cannot be rendered outside the TagGroup component');
  return context;
}

/** The enclosing TagGroup.Item's state. Throws outside one. */
export function useTagGroupItem() {
  const context = useContext(TagGroupItemContext);
  if (context === undefined) throw new Error('TagGroup.Item compound components cannot be rendered outside TagGroup.Item');
  return context;
}

// --------------------------------------------------

function TagGroupRoot({
  children,
  selectionMode = 'none',
  selectedKeys: selectedKeysProp,
  defaultSelectedKeys,
  onSelectionChange: onSelectionChangeProp,
  disabledKeys: disabledKeysProp,
  onRemove,
  size = 'md',
  variant = 'default',
  isDisabled = false,
  isInvalid = false,
  isRequired = false,
  animation: _animation,
  render,
  className,
  ...rest
}: TagGroupProps) {
  const isControlled = selectedKeysProp !== undefined;
  const [internalKeys, setInternalKeys] = useState(() => new Set<TagKey>(defaultSelectedKeys ?? []));
  const selectedKeys = useMemo(
    () => (isControlled ? new Set<TagKey>(selectedKeysProp) : internalKeys),
    [isControlled, selectedKeysProp, internalKeys]
  );
  const disabledKeys = useMemo(() => new Set<TagKey>(disabledKeysProp ?? []), [disabledKeysProp]);

  const contextValue = useMemo<TagGroupContextValue>(
    () => ({
      selectionMode,
      selectedKeys,
      onSelectionChange: (keys) => {
        if (!isControlled) setInternalKeys(keys);
        onSelectionChangeProp?.(keys);
      },
      disabledKeys,
      isDisabled,
      isInvalid,
      isRequired,
      onRemove,
      size,
      variant,
    }),
    [selectionMode, selectedKeys, isControlled, onSelectionChangeProp, disabledKeys, isDisabled, isInvalid, isRequired, onRemove, size, variant]
  );
  const formField = useMemo(
    () => ({ isDisabled, isInvalid, isRequired, hasFieldPadding: false }),
    [isDisabled, isInvalid, isRequired]
  );

  return (
    <TagGroupContext.Provider value={contextValue}>
      <FormFieldContext.Provider value={formField}>
        <Render.View
          render={render}
          renderState={{ isDisabled, isInvalid }}
          className={tagGroupClassNames.root({ className })}
          {...rest}
        >
          {children}
        </Render.View>
      </FormFieldContext.Provider>
    </TagGroupContext.Provider>
  );
}

// --------------------------------------------------

function TagGroupList({ children, render, className, renderEmptyState, ...rest }: TagGroupListProps) {
  const hasChildren = Children.count(children) > 0;
  return (
    <Render.View render={render} className={tagGroupClassNames.list({ className })} {...rest}>
      {hasChildren ? children : renderEmptyState?.()}
    </Render.View>
  );
}

// --------------------------------------------------

/**
 * Absolute-fill layer behind a tag's content. heroui-native fills it from the theme (a glass blur)
 * by default; here it renders only when passed as the tag's `background`.
 */
function TagGroupItemBackground({ className, ...rest }: TagGroupItemBackgroundProps) {
  const { size } = useTagGroup();
  return <View className={tagGroupClassNames.tagBackground({ size, className })} {...rest} />;
}

// --------------------------------------------------

/** One tag. Pressing it toggles its selection in `single` and `multiple` selection modes. */
function TagGroupItem({
  children,
  render,
  className,
  style,
  id,
  isDisabled: isDisabledProp,
  background,
  onPress,
  ...rest
}: TagGroupItemProps) {
  const group = useTagGroup();
  const isSelected = group.selectedKeys.has(id);
  const isDisabled = group.isDisabled || group.disabledKeys.has(id) || (isDisabledProp ?? false);

  const handlePress = () => {
    if (group.selectionMode === 'single') {
      group.onSelectionChange(isSelected ? new Set() : new Set([id]));
    } else if (group.selectionMode === 'multiple') {
      const keys = new Set(group.selectedKeys);
      if (isSelected) keys.delete(id);
      else keys.add(id);
      group.onSelectionChange(keys);
    }
    onPress?.();
  };

  const itemValue = useMemo<TagGroupItemContextValue>(
    () => ({ id, isSelected, isDisabled, allowsRemoving: group.onRemove !== undefined }),
    [id, isSelected, isDisabled, group.onRemove]
  );

  const renderProps: TagRenderProps = { isSelected, isDisabled };
  const content =
    typeof children === 'function' ? (
      children(renderProps)
    ) : typeof children === 'string' || typeof children === 'number' ? (
      <TagGroupItemLabel>{children}</TagGroupItemLabel>
    ) : (
      children
    );

  return (
    <TagGroupItemContext.Provider value={itemValue}>
      <Render.Pressable
        render={render}
        renderState={renderProps}
        className={tagGroupClassNames.tag({ variant: group.variant, size: group.size, isSelected, isDisabled, className })}
        style={{ cornerCurve: 'continuous', ...style }}
        pressScale={false}
        isDisabled={isDisabled}
        onPress={handlePress}
        {...rest}
      >
        {background ?? null}
        {content}
      </Render.Pressable>
    </TagGroupItemContext.Provider>
  );
}

// --------------------------------------------------

function TagGroupItemLabel({ children, render, className, ...rest }: TagGroupItemLabelProps) {
  const { isSelected, isDisabled } = useTagGroupItem();
  const { size } = useTagGroup();
  return (
    <Render.Text
      render={render}
      renderState={{ isSelected, isDisabled }}
      className={tagGroupClassNames.tagLabel({ size, isSelected, className })}
      {...rest}
    >
      {children}
    </Render.Text>
  );
}

// --------------------------------------------------

/** Removes its tag: calls the group's `onRemove` with the tag's key. */
function TagGroupItemRemoveButton({
  children,
  render,
  className,
  iconProps,
  onPress,
  ...rest
}: TagGroupItemRemoveButtonProps) {
  const { onRemove } = useTagGroup();
  const { id, isSelected, isDisabled } = useTagGroupItem();
  const fieldForeground = useCSSVariable('--color-field-foreground');
  const accentSoftForeground = useCSSVariable('--color-accent-soft-foreground');
  const defaultColor = isSelected ? accentSoftForeground : fieldForeground;

  // Its own press, so removing doesn't also toggle the tag.
  return (
    <Render.Pressable
      render={render}
      renderState={{ isDisabled }}
      className={tagGroupClassNames.removeButton({ className })}
      pressScale={false}
      isDisabled={isDisabled}
      onPress={() => {
        onRemove?.(new Set([id]));
        onPress?.();
      }}
      {...rest}
    >
      {children ?? (
        <CloseIcon
          size={iconProps?.size ?? 12}
          color={iconProps?.color ?? (typeof defaultColor === 'string' ? defaultColor : undefined)}
        />
      )}
    </Render.Pressable>
  );
}

// --------------------------------------------------

TagGroupRoot.displayName = DISPLAY_NAME.TAG_GROUP_ROOT;
TagGroupList.displayName = DISPLAY_NAME.TAG_GROUP_LIST;
TagGroupItem.displayName = DISPLAY_NAME.TAG_GROUP_ITEM;
TagGroupItemBackground.displayName = DISPLAY_NAME.TAG_GROUP_ITEM_BACKGROUND;
TagGroupItemLabel.displayName = DISPLAY_NAME.TAG_GROUP_ITEM_LABEL;
TagGroupItemRemoveButton.displayName = DISPLAY_NAME.TAG_GROUP_ITEM_REMOVE_BUTTON;

/**
 * Compound TagGroup component, like heroui-native's.
 *
 * @component TagGroup - Selection (`none`, `single`, `multiple`; controlled or not), disabled
 * keys, removal, size and variant.
 * @component TagGroup.List - Wrapping row of tags, with `renderEmptyState`.
 * @component TagGroup.Item - One tag; a string child renders an ItemLabel.
 * @component TagGroup.ItemLabel - The tag's text.
 * @component TagGroup.ItemRemoveButton - Removes the tag through `onRemove`.
 * @component TagGroup.ItemBackground - Absolute-fill layer behind a tag's content.
 */
const TagGroup = Object.assign(TagGroupRoot, {
  List: TagGroupList,
  Item: TagGroupItem,
  ItemBackground: TagGroupItemBackground,
  ItemLabel: TagGroupItemLabel,
  ItemRemoveButton: TagGroupItemRemoveButton,
});

export default TagGroup;
