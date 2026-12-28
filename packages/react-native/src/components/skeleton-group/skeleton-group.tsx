import { useMemo } from 'react';
import Animated from 'react-native-reanimated';
import Skeleton from '../skeleton/skeleton';
import {
  mergeSettings,
  SkeletonGroupProvider,
  useSkeletonGroup,
} from '../skeleton/skeleton.context';
import { DISPLAY_NAME } from './skeleton-group.constants';
import { skeletonGroupClassNames } from './skeleton-group.styles';
import type { SkeletonGroupRootProps } from './skeleton-group.types';

// --------------------------------------------------

const SkeletonGroupRoot: React.FC<SkeletonGroupRootProps> = (props) => {
  const {
    children,
    isLoading,
    variant,
    animation,
    highlightColor,
    classNames,
    isSkeletonOnly = false,
    className,
    ...restProps
  } = props;

  const parentGroup = useSkeletonGroup();

  const settings = useMemo(
    () =>
      mergeSettings(parentGroup, {
        isLoading,
        variant,
        animation,
        highlightColor,
        classNames,
      }),
    [parentGroup, isLoading, variant, animation, highlightColor, classNames]
  );

  if (isSkeletonOnly && settings.isLoading === false) {
    return null;
  }

  return (
    <SkeletonGroupProvider value={settings}>
      <Animated.View
        aria-busy={settings.isLoading}
        className={skeletonGroupClassNames.root({ className })}
        {...restProps}
      >
        {children}
      </Animated.View>
    </SkeletonGroupProvider>
  );
};

// --------------------------------------------------

SkeletonGroupRoot.displayName = DISPLAY_NAME.SKELETON_GROUP_ROOT;

/**
 * Compound SkeletonGroup component for managing multiple skeleton loading states
 *
 * @component SkeletonGroup - Root container with the settings of every
 * Skeleton and Skeleton.Text inside it: isLoading, variant, animation,
 * highlightColor and classNames. A skeleton's own values win, and its
 * `animation` and `classNames` add to the group's. A group inside a group
 * follows it the same way. View props go to the container.
 *
 * @component SkeletonGroup.Item - The same component as Skeleton.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/skeleton-group
 */
const SkeletonGroup = Object.assign(SkeletonGroupRoot, {
  /** @optional The same component as Skeleton */
  Item: Skeleton,
});

export default SkeletonGroup;
