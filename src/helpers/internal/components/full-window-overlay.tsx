import type { ReactNode } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import ReactNativeScreensPackage from '../../../optional/react-native-screens';
import TrueSheetPackage from '../../../optional/true-sheet';

const NativeFullWindowOverlay = ReactNativeScreensPackage?.FullWindowOverlay;
const TrueSheetOverlay = TrueSheetPackage?.TrueSheetOverlay;

/**
 * Options for rendering in the iOS full-window overlay (`fullWindow`)
 */
export interface FullWindowOptions {
  /**
   * Whether VoiceOver treats the overlay as a modal container. When `true`,
   * VoiceOver is restricted to the overlay's content; when `false`, elements
   * behind it stay reachable.
   * @default false
   * @platform ios
   * @unstable Maps to react-native-screens' `accessibilityViewIsModal` on the
   * overlay container and may change with a future react-native-screens
   * release.
   */
  accessibilityContainerViewIsModal?: boolean;
}

/**
 * `fullWindow` prop: `true` or options to render in the iOS full-window
 * overlay, `false` to render in the regular tree.
 */
export type FullWindowProp = boolean | FullWindowOptions;

/**
 * Whether content renders in the iOS full-window overlay: `fullWindow` is set,
 * the platform is iOS and react-native-screens is installed.
 *
 * Portal content that does must render in place instead of also being
 * teleported: the overlay is a native portal of its own, and two native moves
 * break one-shot behaviour such as `TextInput` `autoFocus`.
 */
export function isFullWindow(fullWindow: FullWindowProp | undefined): boolean {
  return (
    fullWindow !== undefined &&
    fullWindow !== false &&
    Platform.OS === 'ios' &&
    NativeFullWindowOverlay != null
  );
}

/**
 * Whether `OverlayLayer` hosts its content in a native overlay view (the iOS
 * full-window overlay or the layer above TrueSheet sheets), not in place.
 *
 * A native overlay view has no size in the first layout pass after it
 * mounts: it reports its size from the native side, and its content is laid
 * out again after that. Content that must be laid out at its final size
 * straight away sizes itself from the window dimensions.
 */
export function isNativeOverlayHost(
  fullWindow: FullWindowProp | undefined
): boolean {
  return isFullWindow(fullWindow) || TrueSheetOverlay != null;
}

/**
 * Renders `children` in the native layer above every presented sheet. When
 * TrueSheet is not installed, `children` render where they already do.
 */
export function AboveNativeSheet({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();

  if (!TrueSheetOverlay) {
    return <>{children}</>;
  }

  /**
   * `TrueSheetOverlay` gets its window size from native state, which arrives
   * only after it mounts, so on the first frame it is 0x0 and absolutely
   * filled children (e.g. a centered dialog) lay out against nothing.
   * The window size is the initial size; the native size overrides it as
   * soon as it is reported.
   */
  return (
    <TrueSheetOverlay style={{ width, height }}>{children}</TrueSheetOverlay>
  );
}

/**
 * Layer that overlay content (dialogs, popovers, menus, selects, toasts)
 * renders in:
 *
 * - `fullWindow` on iOS: react-native-screens' full-window overlay. It
 *   attaches the content to the top of the app window, above native modals
 *   (formSheet, pageSheet, React Native `Modal`) and their native headers. It
 *   does not render above the software keyboard, which has its own system
 *   window, and it blocks the React Native element inspector while mounted.
 * - Inside a `PortalScope`: the scope's container, as is.
 * - Otherwise: the layer above presented TrueSheet sheets.
 */
export function OverlayLayer({
  fullWindow = false,
  isInPortalScope = false,
  children,
}: {
  fullWindow?: FullWindowProp;
  isInPortalScope?: boolean;
  children: ReactNode;
}) {
  if (NativeFullWindowOverlay && isFullWindow(fullWindow)) {
    const accessibilityContainerViewIsModal =
      typeof fullWindow === 'object'
        ? fullWindow.accessibilityContainerViewIsModal
        : undefined;

    return (
      <NativeFullWindowOverlay
        unstable_accessibilityContainerViewIsModal={
          accessibilityContainerViewIsModal ?? false
        }
      >
        <AboveNativeSheet>{children}</AboveNativeSheet>
      </NativeFullWindowOverlay>
    );
  }

  if (isInPortalScope) {
    return <>{children}</>;
  }

  return <AboveNativeSheet>{children}</AboveNativeSheet>;
}
