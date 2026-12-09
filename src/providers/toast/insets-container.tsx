import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  isNativeOverlayHost,
  OverlayLayer,
  type FullWindowProp,
} from '../../helpers/internal/components';
import type { ToastInsets } from './types';

interface InsetsContainerProps {
  /**
   * Render toasts in the iOS full-window overlay (`true` or options) so they
   * show above native modals, or in the regular tree (`false`)
   */
  fullWindow: FullWindowProp;
  /**
   * Distance from the screen edges, per edge. A value replaces the safe area
   * inset of its edge; an edge that is left out uses the default:
   * - iOS: safe area inset + 0px (top), + 6px (bottom), + 12px (left/right)
   * - Android: safe area inset + 12px (all edges)
   */
  insets?: ToastInsets;
  /**
   * Custom wrapper function to wrap the toast content
   * Receives children and should return a component that wraps them
   * The wrapper should apply flex: 1 (via className or style) to ensure proper layout
   * Can be any component wrapper - KeyboardAvoidingView, View, or any custom component
   */
  contentWrapper?: (children: ReactNode) => React.ReactElement;
  /**
   * Layer rendered behind the toasts, across the whole container (the
   * insets do not apply to it)
   */
  backdrop?: ReactNode;
  /**
   * Children to render inside the container
   */
  children: ReactNode;
}

/**
 * Container component that applies inset padding to position toasts
 * away from screen edges and safe areas
 *
 * Resolved per edge:
 * - If a custom inset is provided, it is used as is (it replaces the safe
 *   area inset and the default padding of that edge)
 * - If not provided, uses platform-specific defaults:
 *   - iOS: safe area inset + 0px for top, + 6px for bottom, + 12px for left/right
 *   - Android: safe area inset + 12px for all edges
 */
export function InsetsContainer({
  insets,
  contentWrapper,
  backdrop,
  children,
  fullWindow,
}: InsetsContainerProps) {
  const safeAreaInsets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  /**
   * A native overlay view has no size in the first layout pass after it
   * mounts, so the first toast would be laid out against a zero-size
   * container and moved once the overlay reports its size (visible as a jump,
   * or as a slide from the corner on a toast with a layout transition). The
   * overlay covers the window, so the container takes the window size up
   * front. The height is only applied on iOS, where the overlay is known to
   * match the window height.
   */
  const overlaySizeStyle = useMemo(
    () =>
      isNativeOverlayHost(fullWindow)
        ? {
            minWidth: windowWidth,
            minHeight: Platform.OS === 'ios' ? windowHeight : undefined,
          }
        : undefined,
    [fullWindow, windowWidth, windowHeight]
  );

  const finalInsets = useMemo(() => {
    return {
      top: insets?.top ?? safeAreaInsets.top + (Platform.OS === 'ios' ? 0 : 12),
      bottom:
        insets?.bottom ??
        safeAreaInsets.bottom + (Platform.OS === 'ios' ? 6 : 12),
      left: insets?.left ?? safeAreaInsets.left + 12,
      right: insets?.right ?? safeAreaInsets.right + 12,
    };
  }, [safeAreaInsets, insets]);

  const content = (
    <View
      className="absolute inset-0 pointer-events-box-none"
      style={[
        {
          paddingTop: finalInsets.top,
          paddingBottom: finalInsets.bottom,
          paddingLeft: finalInsets.left,
          paddingRight: finalInsets.right,
        },
        overlaySizeStyle,
      ]}
    >
      {backdrop}
      {contentWrapper ? contentWrapper(children) : children}
    </View>
  );

  return <OverlayLayer fullWindow={fullWindow}>{content}</OverlayLayer>;
}
