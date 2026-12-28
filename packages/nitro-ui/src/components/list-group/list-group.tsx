import { Image, View } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import chevronRight from '../../assets/chevron-right.svg';
import { HeroText } from '../../helpers/internal/components';
import { Render } from '../../primitives';
import { Surface } from '../surface';
import { DEFAULT_ICON_SIZE, DISPLAY_NAME } from './list-group.constants';
import { listGroupClassNames } from './list-group.styles';
import type {
  ListGroupItemContentProps,
  ListGroupItemDescriptionProps,
  ListGroupItemPrefixProps,
  ListGroupItemProps,
  ListGroupItemSuffixProps,
  ListGroupItemTitleProps,
  ListGroupRootProps,
} from './list-group.types';

function ListGroupRoot({ variant = 'default', className, ...rest }: ListGroupRootProps) {
  return <Surface variant={variant} className={listGroupClassNames.root({ className })} {...rest} />;
}

// --------------------------------------------------

/** A Pressable row in heroui-native, with no press feedback of its own. */
function ListGroupItem({ onPress, disabled, render, className, ...rest }: ListGroupItemProps) {
  return (
    <Render.Pressable
      render={render}
      renderState={{ isDisabled: disabled }}
      className={listGroupClassNames.item({ className })}
      onPress={onPress}
      isDisabled={disabled || onPress === undefined}
      pressScale={false}
      {...rest}
    />
  );
}

function ListGroupItemPrefix(props: ListGroupItemPrefixProps) {
  return <View {...props} />;
}

function ListGroupItemContent({ className, ...rest }: ListGroupItemContentProps) {
  return <View className={listGroupClassNames.itemContent({ className })} {...rest} />;
}

function ListGroupItemTitle({ className, ...rest }: ListGroupItemTitleProps) {
  return <HeroText className={listGroupClassNames.itemTitle({ className })} {...rest} />;
}

function ListGroupItemDescription({ className, ...rest }: ListGroupItemDescriptionProps) {
  return <HeroText className={listGroupClassNames.itemDescription({ className })} {...rest} />;
}

function ListGroupItemSuffix({ iconProps, children, ...rest }: ListGroupItemSuffixProps) {
  const muted = useCSSVariable('--color-muted');
  const size = iconProps?.size ?? DEFAULT_ICON_SIZE;
  const tintColor = iconProps?.color ?? (typeof muted === 'string' ? muted : undefined);
  return (
    <View {...rest}>
      {children ?? (
        <View className={listGroupClassNames.itemSuffixIcon()}>
          <Image image={chevronRight} resizeMode="contain" layout={{ width: size, height: size }} style={{ tintColor }} />
        </View>
      )}
    </View>
  );
}

// --------------------------------------------------

ListGroupRoot.displayName = DISPLAY_NAME.ROOT;
ListGroupItem.displayName = DISPLAY_NAME.ITEM;
ListGroupItemPrefix.displayName = DISPLAY_NAME.ITEM_PREFIX;
ListGroupItemContent.displayName = DISPLAY_NAME.ITEM_CONTENT;
ListGroupItemTitle.displayName = DISPLAY_NAME.ITEM_TITLE;
ListGroupItemDescription.displayName = DISPLAY_NAME.ITEM_DESCRIPTION;
ListGroupItemSuffix.displayName = DISPLAY_NAME.ITEM_SUFFIX;

const ListGroup = Object.assign(ListGroupRoot, {
  Item: ListGroupItem,
  ItemPrefix: ListGroupItemPrefix,
  ItemContent: ListGroupItemContent,
  ItemTitle: ListGroupItemTitle,
  ItemDescription: ListGroupItemDescription,
  ItemSuffix: ListGroupItemSuffix,
});

export default ListGroup;
