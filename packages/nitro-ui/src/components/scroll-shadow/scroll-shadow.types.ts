import type { ReactElement, Ref } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';

/**
 * Orientation of the scroll shadow
 * @default 'vertical'
 */
export type ScrollShadowOrientation = 'horizontal' | 'vertical';

/**
 * Visibility mode for the scroll shadows
 * - 'auto': Shows shadows based on scroll position and content overflow
 * - 'top': Only shows top shadow (for vertical) or left shadow (for horizontal)
 * - 'bottom': Only shows bottom shadow (for vertical) or right shadow (for horizontal)
 * - 'left': Only shows left shadow (for horizontal orientation)
 * - 'right': Only shows right shadow (for horizontal orientation)
 * - 'both': Shows both shadows, still following the scroll position
 * - 'none': Hides all shadows
 * @default 'auto'
 */
export type ScrollShadowVisibility = 'auto' | 'top' | 'bottom' | 'left' | 'right' | 'both' | 'none';

/**
 * Animation configuration for the ScrollShadow root. `false` or `'disabled'` hides the shadows
 * without fading them out.
 */
export type ScrollShadowRootAnimation =
  | boolean
  | 'disabled'
  | {
      opacity?: {
        /**
         * Opacity values [initial, active]. The bottom/right shadow uses them reversed.
         * @default [0, 1]
         */
        value?: [number, number];
      };
    };

/**
 * Props for the ScrollShadow component
 */
export interface ScrollShadowProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;

  /**
   * The scroll view to enhance with shadows: a NitroUI `ScrollView` whose single child is its
   * `ScrollViewContent`, which ScrollShadow measures to know when the end is reached.
   */
  children: ReactElement;

  /**
   * Size (height/width) of the gradient shadow in points
   * @default 50
   */
  size?: number;

  /**
   * Orientation of the scroll shadow
   * If not provided, it is detected from the child's `horizontal` prop
   * @default 'vertical'
   */
  orientation?: ScrollShadowOrientation;

  /**
   * Visibility mode for the shadows
   * @default 'auto'
   */
  visibility?: ScrollShadowVisibility;

  /**
   * Custom color for the gradient shadow
   * If not provided, uses the theme's background color
   */
  color?: string;

  /**
   * Whether the shadow effect is enabled
   * @default true
   */
  isEnabled?: boolean;

  /**
   * Animation configuration for scroll shadow
   */
  animation?: ScrollShadowRootAnimation;
}
