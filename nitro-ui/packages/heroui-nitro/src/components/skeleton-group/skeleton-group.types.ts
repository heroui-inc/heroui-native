import type { ReactNode } from 'react';
import type { SkeletonProps } from '../skeleton/skeleton.types';

/**
 * Props for the SkeletonGroup root component. `isLoading`, `variant`, `animation` and the
 * other Skeleton props flow to every `SkeletonGroup.Item`; `className`, `style`, `layout` and
 * `ref` apply to the group's container.
 */
export interface SkeletonGroupRootProps extends Omit<SkeletonProps, 'children'> {
  children?: ReactNode;
  /**
   * When true, hides the entire group when isLoading is false.
   * Use this to prevent layout issues when skeleton contains wrapper elements.
   * @default false
   */
  isSkeletonOnly?: boolean;
}

/**
 * Context value for SkeletonGroup provider: the Skeleton props the items inherit
 */
export interface SkeletonGroupContextValue
  extends Omit<SkeletonGroupRootProps, 'children' | 'className' | 'style' | 'layout' | 'ref' | 'isSkeletonOnly'> {}

/**
 * Props for the SkeletonGroup.Item component
 */
export interface SkeletonGroupItemProps extends SkeletonProps {}
