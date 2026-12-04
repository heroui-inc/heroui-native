import { createContext, useContext } from 'react';
import { View } from 'nitro-ui-renderer';
import Skeleton from '../skeleton/skeleton';
import { DISPLAY_NAME } from './skeleton-group.constants';
import { skeletonGroupClassNames } from './skeleton-group.styles';
import type {
  SkeletonGroupContextValue,
  SkeletonGroupItemProps,
  SkeletonGroupRootProps,
} from './skeleton-group.types';

const SkeletonGroupContext = createContext<SkeletonGroupContextValue | undefined>(undefined);

/** The Skeleton props of the closest SkeletonGroup. */
export function useSkeletonGroupContext() {
  const context = useContext(SkeletonGroupContext);
  if (context === undefined) {
    throw new Error('useSkeletonGroupContext: must be used within a SkeletonGroup');
  }
  return context;
}

// --------------------------------------------------

function SkeletonGroupRoot(props: SkeletonGroupRootProps) {
  const { ref, children, className, style, layout, isSkeletonOnly = false, ...skeletonProps } = props;

  if (isSkeletonOnly && skeletonProps.isLoading === false) {
    return null;
  }

  return (
    <SkeletonGroupContext.Provider value={skeletonProps}>
      <View ref={ref} className={skeletonGroupClassNames.root({ className })} style={style} layout={layout}>
        {children}
      </View>
    </SkeletonGroupContext.Provider>
  );
}

// --------------------------------------------------

function SkeletonGroupItem(props: SkeletonGroupItemProps) {
  const context = useSkeletonGroupContext();
  return <Skeleton {...context} {...props} />;
}

// --------------------------------------------------

SkeletonGroupRoot.displayName = DISPLAY_NAME.SKELETON_GROUP_ROOT;
SkeletonGroupItem.displayName = DISPLAY_NAME.SKELETON_GROUP_ITEM;

/**
 * Compound SkeletonGroup component for managing multiple skeleton loading states
 *
 * @component SkeletonGroup - Root container that provides centralized control for all skeleton items.
 * Passes isLoading, variant, and animation to child items via context.
 *
 * @component SkeletonGroup.Item - Individual skeleton item that inherits props from the parent group.
 * Can override group props with its own props for specific customization.
 */
const SkeletonGroup = Object.assign(SkeletonGroupRoot, {
  /** @optional Individual skeleton item that inherits group settings */
  Item: SkeletonGroupItem,
});

export default SkeletonGroup;
