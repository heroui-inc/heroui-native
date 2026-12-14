import { createContext, forwardRef, useContext, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { withUniwind } from 'uniwind';
import { ChevronRightIcon, HeroText } from '../../helpers/internal/components';
import { usePressState } from '../../helpers/internal/motion';
import type {
  PressableRef,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import { toDataAttributes } from '../../helpers/internal/utils';
import * as Render from '../../primitives/render';
import Surface from '../surface/surface';
import { DEFAULT_ICON_SIZE, DISPLAY_NAME } from './list-group.constants';
import listGroupClassNames, { styleSheet } from './list-group.styles';
import type {
  ListGroupItemContentProps,
  ListGroupItemDescriptionProps,
  ListGroupItemPrefixProps,
  ListGroupItemProps,
  ListGroupItemSuffixProps,
  ListGroupItemTitleProps,
  ListGroupRootProps,
} from './list-group.types';

/**
 * The item's state as data attributes, shared with its title, description
 * and suffix (and the suffix's default icon)
 */
const ItemDataContext = createContext(
  toDataAttributes({ pressed: false, disabled: false })
);

/** The default chevron takes its color from a class (`colorClassName`) */
const StyledChevronRightIcon = withUniwind(ChevronRightIcon);

// --------------------------------------------------

const ListGroupRoot = forwardRef<ViewRef, ListGroupRootProps>((props, ref) => {
  const {
    children,
    variant = 'default',
    className,
    style,
    ...restProps
  } = props;

  const rootClassName = listGroupClassNames.root({ className });

  return (
    <Surface
      ref={ref}
      variant={variant}
      className={rootClassName}
      style={[styleSheet.root, style]}
      {...restProps}
    >
      {children}
    </Surface>
  );
});

// --------------------------------------------------

const ListGroupItem = forwardRef<PressableRef, ListGroupItemProps>(
  (props, ref) => {
    const { children, className, onPressIn, onPressOut, ...restProps } = props;

    const isDisabled = restProps.disabled === true;

    const { isPressed, handlePressIn, handlePressOut } = usePressState({
      onPressIn,
      onPressOut,
    });

    const dataAttributes = useMemo(
      () => toDataAttributes({ pressed: isPressed, disabled: isDisabled }),
      [isPressed, isDisabled]
    );

    const itemClassName = listGroupClassNames.item({ className });

    const Component = restProps.render ? Render.Pressable : Pressable;

    return (
      <ItemDataContext.Provider value={dataAttributes}>
        <Component
          ref={ref}
          className={itemClassName}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          {...restProps}
          {...dataAttributes}
        >
          {children}
        </Component>
      </ItemDataContext.Provider>
    );
  }
);

// --------------------------------------------------

const ListGroupItemPrefix = forwardRef<ViewRef, ListGroupItemPrefixProps>(
  (props, ref) => {
    const { children, ...restProps } = props;

    return (
      <View ref={ref} {...restProps}>
        {children}
      </View>
    );
  }
);

// --------------------------------------------------

const ListGroupItemContent = forwardRef<ViewRef, ListGroupItemContentProps>(
  (props, ref) => {
    const { children, className, style, ...restProps } = props;

    const contentClassName = listGroupClassNames.itemContent({ className });

    return (
      <View ref={ref} className={contentClassName} style={style} {...restProps}>
        {children}
      </View>
    );
  }
);

// --------------------------------------------------

const ListGroupItemTitle = forwardRef<TextRef, ListGroupItemTitleProps>(
  (props, ref) => {
    const { children, className, ...restProps } = props;

    const titleClassName = listGroupClassNames.itemTitle({ className });
    const dataAttributes = useContext(ItemDataContext);

    return (
      <HeroText
        ref={ref}
        className={titleClassName}
        {...restProps}
        {...dataAttributes}
      >
        {children}
      </HeroText>
    );
  }
);

// --------------------------------------------------

const ListGroupItemDescription = forwardRef<
  TextRef,
  ListGroupItemDescriptionProps
>((props, ref) => {
  const { children, className, ...restProps } = props;

  const descriptionClassName = listGroupClassNames.itemDescription({
    className,
  });
  const dataAttributes = useContext(ItemDataContext);

  return (
    <HeroText
      ref={ref}
      className={descriptionClassName}
      {...restProps}
      {...dataAttributes}
    >
      {children}
    </HeroText>
  );
});

// --------------------------------------------------

const ListGroupItemSuffix = forwardRef<ViewRef, ListGroupItemSuffixProps>(
  (props, ref) => {
    const { children, iconProps, ...restProps } = props;

    const dataAttributes = useContext(ItemDataContext);

    const suffixIconClassName = listGroupClassNames.itemSuffixIcon();

    return (
      <View ref={ref} {...restProps} {...dataAttributes}>
        {children ?? (
          <View className={suffixIconClassName}>
            <StyledChevronRightIcon
              size={iconProps?.size}
              defaultSize={DEFAULT_ICON_SIZE}
              className={iconProps?.className}
              color={iconProps?.color}
              colorClassName={listGroupClassNames.itemSuffixIconColor({
                className: iconProps?.colorClassName,
              })}
              {...dataAttributes}
            />
          </View>
        )}
      </View>
    );
  }
);

// --------------------------------------------------

ListGroupRoot.displayName = DISPLAY_NAME.ROOT;
ListGroupItem.displayName = DISPLAY_NAME.ITEM;
ListGroupItemPrefix.displayName = DISPLAY_NAME.ITEM_PREFIX;
ListGroupItemContent.displayName = DISPLAY_NAME.ITEM_CONTENT;
ListGroupItemTitle.displayName = DISPLAY_NAME.ITEM_TITLE;
ListGroupItemDescription.displayName = DISPLAY_NAME.ITEM_DESCRIPTION;
ListGroupItemSuffix.displayName = DISPLAY_NAME.ITEM_SUFFIX;

/**
 * Compound ListGroup component with sub-components
 *
 * @component ListGroup - Surface-based container that groups related list items.
 * Supports all Surface variants (default, secondary, tertiary, transparent).
 *
 * @component ListGroup.Item - Horizontal flex-row container for a single item,
 * providing consistent spacing and alignment. Carries `data-pressed` and
 * `data-disabled`, shared with ItemTitle, ItemDescription and ItemSuffix.
 *
 * @component ListGroup.ItemPrefix - Optional leading content slot for icons,
 * avatars, or other visual elements.
 *
 * @component ListGroup.ItemContent - Flex-1 wrapper for title and description,
 * occupying the remaining horizontal space.
 *
 * @component ListGroup.ItemTitle - Primary text label styled with foreground color
 * and medium font weight.
 *
 * @component ListGroup.ItemDescription - Secondary text styled with muted color
 * and smaller font size.
 *
 * @component ListGroup.ItemSuffix - Optional trailing content slot. Renders a
 * chevron-right icon by default; accepts children to override the default icon.
 * Supports iconProps (size, color, colorClassName) for customising the
 * default chevron.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/list-group
 */
const CompoundListGroup = Object.assign(ListGroupRoot, {
  /** @optional Single item row with flex-row layout */
  Item: ListGroupItem,
  /** @optional Leading visual element (icon / avatar) */
  ItemPrefix: ListGroupItemPrefix,
  /** @optional Flex-1 content wrapper for title and description */
  ItemContent: ListGroupItemContent,
  /** @optional Primary text label */
  ItemTitle: ListGroupItemTitle,
  /** @optional Secondary descriptive text */
  ItemDescription: ListGroupItemDescription,
  /** @optional Trailing element, defaults to chevron-right icon */
  ItemSuffix: ListGroupItemSuffix,
});

export default CompoundListGroup;
