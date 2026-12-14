import {
  Children,
  createContext as createReactContext,
  forwardRef,
  useContext,
  useMemo,
} from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { withUniwind } from 'uniwind';
import {
  HeroText,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import { CloseIcon } from '../../helpers/internal/components/close-icon';
import {
  AnimationSettingsProvider,
  FormFieldProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import {
  createMotionComponent,
  resolvePressableStyle,
  useMotionRootDisabled,
  useMotionTransition,
  usePressState,
  type MotionLayer,
} from '../../helpers/internal/motion';
import type {
  PressableRef,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import {
  childrenToString,
  createContext,
  toDataAttributes,
} from '../../helpers/internal/utils';
import * as TagGroupPrimitives from '../../primitives/tag-group';
import {
  useItemContext as usePrimitiveItemContext,
  useRootContext as usePrimitiveRootContext,
} from '../../primitives/tag-group';
import { DISPLAY_NAME, ITEM_MOTION } from './tag-group.constants';
import { tagGroupClassNames, tagGroupStyleSheet } from './tag-group.styles';
import type {
  TagGroupContextValue,
  TagGroupItemBackgroundProps,
  TagGroupItemLabelProps,
  TagGroupItemProps,
  TagGroupItemRemoveButtonProps,
  TagGroupListProps,
  TagGroupProps,
} from './tag-group.types';

/**
 * Internal context for size and variant. Not exported — consumers use useTagGroup or useTagGroupItem.
 */
const [TagGroupProvider, useInnerTagGroupContext] =
  createContext<TagGroupContextValue>({
    name: 'TagGroupContext',
  });

/** Re-exports primitive useRootContext */
const useTagGroup = usePrimitiveRootContext;

/** Re-exports primitive useItemContext */
const useTagGroupItem = usePrimitiveItemContext;

/** The remove icon takes its color from a class (`colorClassName`) */
const StyledCloseIcon = withUniwind(CloseIcon);

/**
 * The tag and its label resolve `className` before Reanimated sees the
 * style, so a change of class between states (`data-selected`) runs as a CSS
 * transition.
 */
const MotionItem = createMotionComponent(TagGroupPrimitives.Item);
const MotionText = createMotionComponent(HeroText);

/** The tag's state as data attributes, carried by every part inside it */
const TagDataContext = createReactContext(
  toDataAttributes({ selected: false, pressed: false, disabled: false })
);

/** The transition of a tag part, from its own `animation` */
function usePartMotionLayer(
  animation: TagGroupItemProps['animation'],
  base?: MotionLayer['base']
): MotionLayer {
  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const transition = useMotionTransition({
    animation,
    defaults: ITEM_MOTION,
    isAllAnimationsDisabled,
  });

  return useMemo(() => ({ base, transition }), [base, transition]);
}

// --------------------------------------------------

const TagGroupRoot = forwardRef<ViewRef, TagGroupProps>((props, ref) => {
  const {
    children,
    size = 'md',
    variant = 'default',
    className,
    style,
    animation,
    isDisabled = false,
    isInvalid = false,
    isRequired = false,
    ...restProps
  } = props;

  const rootClassName = tagGroupClassNames.root({
    className,
  });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  const formFieldContextValue = useMemo(
    () => ({
      isDisabled: isDisabled ?? false,
      isInvalid: isInvalid ?? false,
      isRequired: isRequired ?? false,
      hasFieldPadding: false,
    }),
    [isDisabled, isInvalid, isRequired]
  );

  const contextValue = useMemo(
    () => ({
      size,
      variant,
    }),
    [size, variant]
  );

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <FormFieldProvider value={formFieldContextValue}>
        <TagGroupProvider value={contextValue}>
          <TagGroupPrimitives.Root
            ref={ref}
            className={rootClassName}
            style={style}
            isDisabled={isDisabled}
            {...restProps}
          >
            {children}
          </TagGroupPrimitives.Root>
        </TagGroupProvider>
      </FormFieldProvider>
    </AnimationSettingsProvider>
  );
});

// --------------------------------------------------

const TagGroupList = forwardRef<ViewRef, TagGroupListProps>((props, ref) => {
  const { children, className, style, renderEmptyState, ...restProps } = props;

  const listClassName = tagGroupClassNames.list({
    className,
  });

  const hasChildren = Children.count(children) > 0;

  return (
    <TagGroupPrimitives.List
      ref={ref}
      className={listClassName}
      style={[tagGroupStyleSheet.list, style] as StyleProp<ViewStyle>}
      {...restProps}
    >
      {hasChildren ? children : renderEmptyState?.()}
    </TagGroupPrimitives.List>
  );
});

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the tag. With
 * no `children`, the active library theme decides the default content:
 * `glass` renders a `GlassView` blur layer; other themes render nothing.
 * Pass `children` to host arbitrary content (gradients, images) with the
 * container's positioning and clipping applied. The fallback color follows
 * the active variant (`surface` → surface token, `default` → default token).
 */
const TagGroupItemBackground = forwardRef<ViewRef, TagGroupItemBackgroundProps>(
  ({ className, ...props }, ref) => {
    const { size, variant } = useInnerTagGroupContext();

    const tagBackgroundClassName = tagGroupClassNames.tagBackground({
      size,
      className,
    });

    return (
      <ThemeBackground
        ref={ref}
        className={tagBackgroundClassName}
        fallbackColor={variant === 'surface' ? 'surface' : 'default'}
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const TagGroupItem = forwardRef<PressableRef, TagGroupItemProps>(
  (props, ref) => {
    const {
      children,
      className,
      style,
      id,
      isDisabled: isDisabledProp,
      background,
      animation,
      onPressIn,
      onPressOut,
      ...restProps
    } = props;

    const { variant, size } = useInnerTagGroupContext();
    const hasDefaultThemeBackground = useHasDefaultThemeBackground();

    const {
      selectedKeys,
      disabledKeys,
      isDisabled: isRootDisabled,
    } = usePrimitiveRootContext();

    const isSelected = selectedKeys.has(id);
    const isDisabled =
      isRootDisabled || disabledKeys.has(id) || (isDisabledProp ?? false);

    const { isPressed, handlePressIn, handlePressOut } = usePressState({
      onPressIn,
      onPressOut,
    });

    const dataAttributes = useMemo(
      () =>
        toDataAttributes({
          selected: isSelected,
          pressed: isPressed,
          disabled: isDisabled,
        }),
      [isSelected, isPressed, isDisabled]
    );

    const tagClassName = tagGroupClassNames.tag({
      variant,
      size,
      className,
    });

    const motionLayer = usePartMotionLayer(animation, tagGroupStyleSheet.tag);

    /**
     * Background layer rendered behind the tag surface.
     * - `undefined`: theme-aware default while unselected (selection paints
     *   its own accent tint) when the active theme registers default
     *   background content
     * - custom node: replaces the default layer
     * - `null`: removes the layer
     */
    const backgroundElement =
      background !== undefined ? (
        background
      ) : hasDefaultThemeBackground && !isSelected ? (
        <TagGroupItemBackground />
      ) : null;

    let content: React.ReactNode;
    if (typeof children === 'function') {
      content = children({ isSelected, isDisabled, isPressed });
    } else {
      const stringifiedChildren = childrenToString(children);
      content = stringifiedChildren ? (
        <TagGroupItemLabel>{stringifiedChildren}</TagGroupItemLabel>
      ) : (
        children
      );
    }

    return (
      <TagDataContext.Provider value={dataAttributes}>
        <MotionItem
          ref={ref}
          id={id}
          isDisabled={isDisabledProp}
          className={tagClassName}
          style={resolvePressableStyle(style, isPressed)}
          motionLayer={motionLayer}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          {...restProps}
          {...dataAttributes}
        >
          {backgroundElement}
          {content}
        </MotionItem>
      </TagDataContext.Provider>
    );
  }
);

// --------------------------------------------------

const TagGroupItemLabel = forwardRef<TextRef, TagGroupItemLabelProps>(
  (props, ref) => {
    const { children, className, animation, ...restProps } = props;

    const dataAttributes = useContext(TagDataContext);
    const { size } = useInnerTagGroupContext();

    const tagLabelClassName = tagGroupClassNames.tagLabel({
      size,
      className,
    });

    const motionLayer = usePartMotionLayer(animation);

    return (
      <TagGroupPrimitives.ItemLabel
        ref={ref}
        render={
          <MotionText
            className={tagLabelClassName}
            motionLayer={motionLayer}
            {...restProps}
            {...dataAttributes}
          />
        }
      >
        {children}
      </TagGroupPrimitives.ItemLabel>
    );
  }
);

// --------------------------------------------------
const TagGroupItemRemoveButton = forwardRef<
  PressableRef,
  TagGroupItemRemoveButtonProps
>((props, ref) => {
  const { children, className, iconProps, hitSlop = 8, ...restProps } = props;

  const dataAttributes = useContext(TagDataContext);

  const removeButtonClassName = tagGroupClassNames.removeButton({
    className,
  });

  const defaultIcon = (
    <StyledCloseIcon
      size={iconProps?.size}
      defaultSize={12}
      className={iconProps?.className}
      color={iconProps?.color}
      colorClassName={tagGroupClassNames.removeButtonIcon({
        className: iconProps?.colorClassName,
      })}
      {...dataAttributes}
    />
  );

  return (
    <TagGroupPrimitives.RemoveButton
      ref={ref}
      className={removeButtonClassName}
      hitSlop={hitSlop}
      {...restProps}
      {...dataAttributes}
    >
      {children ?? defaultIcon}
    </TagGroupPrimitives.RemoveButton>
  );
});

// --------------------------------------------------

TagGroupRoot.displayName = DISPLAY_NAME.TAG_GROUP_ROOT;
TagGroupList.displayName = DISPLAY_NAME.TAG_GROUP_LIST;
TagGroupItem.displayName = DISPLAY_NAME.TAG_GROUP_ITEM;
TagGroupItemBackground.displayName = DISPLAY_NAME.TAG_GROUP_ITEM_BACKGROUND;
TagGroupItemLabel.displayName = DISPLAY_NAME.TAG_GROUP_ITEM_LABEL;
TagGroupItemRemoveButton.displayName =
  DISPLAY_NAME.TAG_GROUP_ITEM_REMOVE_BUTTON;

// --------------------------------------------------

/**
 * Compound TagGroup component with sub-components
 *
 * @component TagGroup - Main container that manages tag selection state,
 * disabled keys, and remove functionality. Provides size and variant
 * context to all child components.
 *
 * @component TagGroup.List - Container for rendering the list of tags
 * with optional empty state rendering.
 *
 * @component TagGroup.Item - Individual tag within the group. Supports string
 * children (auto-wrapped in TagGroup.ItemLabel), render function children,
 * or custom layouts.
 *
 * @component TagGroup.ItemBackground - Absolute-fill background container
 * behind the surface variant's tag. With no children, the active library
 * theme decides the content (glass theme renders a blur layer with a
 * surface-matched fallback). Accepts children to host custom content such as
 * gradients with the container's positioning and clipping applied. Replaceable
 * via the `background` prop on TagGroup.Item.
 *
 * @component TagGroup.ItemLabel - Text label for the tag. Automatically
 * rendered when string children are provided, or can be used explicitly.
 *
 * @component TagGroup.ItemRemoveButton - Remove button for the tag. Must be
 * placed explicitly by the consumer when removal is needed.
 *
 * Props flow from TagGroup to sub-components via context (size, variant).
 *
 * @see Full documentation: https://heroui.com/docs/native/components/tag-group
 */
const TagGroup = Object.assign(TagGroupRoot, {
  /** Container for the list of tags */
  List: TagGroupList,
  /** Individual tag item within the group */
  Item: TagGroupItem,
  /** @optional Theme-aware background container behind the tag surface */
  ItemBackground: TagGroupItemBackground,
  /** Text label for the tag item */
  ItemLabel: TagGroupItemLabel,
  /** Remove button for the tag item */
  ItemRemoveButton: TagGroupItemRemoveButton,
});

export { TagGroup, useTagGroup, useTagGroupItem };
export default TagGroup;
