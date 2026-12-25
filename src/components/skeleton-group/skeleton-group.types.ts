import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';
import type { AnimatedProps } from 'react-native-reanimated';
import type {
  SkeletonProps,
  SkeletonSettings,
} from '../skeleton/skeleton.types';

/**
 * Props for the SkeletonGroup root component. The settings go to the
 * skeletons inside, everything else to the group's own view.
 */
export interface SkeletonGroupRootProps
  extends Omit<AnimatedProps<ViewProps>, 'children'>,
    SkeletonSettings {
  /**
   * Skeletons, and any layout around them
   */
  children?: ReactNode;
  /**
   * When true, hides the entire group when isLoading is false. Only needed
   * when views of your own would stay behind: skeletons without children
   * already render nothing once loaded.
   * @default false
   */
  isSkeletonOnly?: boolean;
  /**
   * Classes for the group's container
   */
  className?: string;
}

/**
 * Props for the SkeletonGroup.Item component, the same as Skeleton's
 */
export interface SkeletonGroupItemProps<TData = unknown>
  extends SkeletonProps<TData> {}
