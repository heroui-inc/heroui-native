import * as React from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
} from 'react';
import { ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import {
  Portal as TeleportPortal,
  PortalHost as TeleportPortalHost,
  usePortal,
} from 'react-native-teleport';
import type { ViewRef } from '../../helpers/internal/types';
import VirtualizedListsPackage from '../../optional/virtualized-lists';

/**
 * Name of the host that `HeroUINativeProvider` mounts after the app content.
 * Overlays target it unless they pass `hostName` or sit inside a `PortalScope`.
 */
export const DEFAULT_PORTAL_HOST = 'HEROUI_NATIVE_DEFAULT_HOST_NAME';

// --------------------------------------------------

type PortalScopeContextValue = {
  /** Host that portals inside this scope target by default */
  hostName: string;
};

const PortalScopeContext = createContext<PortalScopeContextValue | null>(null);

/**
 * Whether the calling component renders inside a `PortalScope`.
 *
 * Overlays use it to skip the iOS full-window overlay: content teleported into
 * a scope's host must stay inside that native container (for example a modal
 * screen) so it is stacked and positioned in the container's own space.
 */
export function useIsInPortalScope(): boolean {
  return useContext(PortalScopeContext) !== null;
}

/**
 * The host a portal written here renders into: the one it names, else the
 * host of the `PortalScope` around it, else the default host.
 */
export function usePortalTargetName(hostName?: string): string {
  const scope = useContext(PortalScopeContext);
  return hostName ?? scope?.hostName ?? DEFAULT_PORTAL_HOST;
}

/**
 * A view that fills each mounted host, by host name.
 *
 * What a portal teleports into a host is measured where it was written
 * until the native side reports the move, which comes after the first
 * layout: a layer that fills the host then measures at the portal's call
 * site, not at the host. The host itself takes no ref. This view sits in
 * the host as an ordinary child, so its rectangle is the host's at any
 * time.
 */
const hostNodes = new Map<string, ViewRef>();

/** The view that fills the host `name`, to measure the host with */
export function getPortalHostNode(name: string): ViewRef | null {
  return hostNodes.get(name) ?? null;
}

// --------------------------------------------------

/**
 * Starts overlay content with no enclosing list or scroll view, as React
 * Native's `Modal` does (same `VirtualizedListContextResetter`, which
 * `@react-native/virtualized-lists` provides for portal-like components; it is
 * installed with React Native and loaded optionally).
 *
 * Overlay content keeps the React tree of its call site, so without this a
 * `FlatList` in the overlay sees a screen's `FlatList` as its parent. A
 * nested list with the same orientation renders a plain `View` instead of a
 * `ScrollView`: it stops scrolling and grows to its full content height,
 * overflowing the overlay.
 * @internal
 */
export function OverlayContextReset({
  children,
}: {
  children: React.ReactNode;
}) {
  const content = (
    <ScrollView.Context.Provider value={null}>
      {children}
    </ScrollView.Context.Provider>
  );
  const VirtualizedListContextResetter =
    VirtualizedListsPackage?.VirtualizedListContextResetter;

  if (!VirtualizedListContextResetter) {
    return content;
  }

  return (
    <VirtualizedListContextResetter>{content}</VirtualizedListContextResetter>
  );
}

// --------------------------------------------------

const warnedMissingHosts = new Set<string>();

function warnMissingHost(hostName: string) {
  if (!__DEV__ || warnedMissingHosts.has(hostName)) return;
  warnedMissingHosts.add(hostName);
  console.warn(
    `[heroui-native] Portal: no <PortalHost name="${hostName}" /> is mounted, so the portal renders nothing. ` +
      'Mount a host with that name, render the overlay inside HeroUINativeProvider, or remove the `hostName` prop.'
  );
}

// --------------------------------------------------

export type PortalProps = {
  /**
   * Optional label for the portal. Names do not need to be unique: each
   * portal instance is tracked on its own.
   */
  name?: string;
  /**
   * Host to render into. Defaults to the nearest `PortalScope`'s host, then to
   * the provider's default host.
   */
  hostName?: string;
  /**
   * Render `children` where they are written instead of moving them into a
   * host. Used internally when overlay content renders in the iOS full-window
   * overlay (`fullWindow`): that overlay already lifts the content above the
   * app, and moving it a second time breaks one-shot native behaviour such as
   * `autoFocus`.
   * @internal
   */
  inPlace?: boolean;
  children: React.ReactNode;
};

/**
 * Renders `children` inside a `PortalHost` elsewhere in the native view tree.
 *
 * Built on `react-native-teleport`: the native views are re-parented into the
 * host, while the React tree stays where `<Portal>` is written. Context from
 * the call site (theme, layout direction, navigation, your own providers) and
 * component state are therefore preserved, and updates render in the same
 * commit as the rest of the screen.
 */
export function Portal({
  name,
  hostName,
  inPlace = false,
  children,
}: PortalProps) {
  const scope = useContext(PortalScopeContext);
  const target = hostName ?? scope?.hostName ?? DEFAULT_PORTAL_HOST;
  const { isHostAvailable } = usePortal(target);

  // Hosts register in an effect, so a portal rendered in the same commit as
  // its host sees it as unavailable once. Only warn if it is still missing
  // after mount.
  const isHostAvailableRef = useRef(isHostAvailable);
  isHostAvailableRef.current = isHostAvailable;
  useEffect(() => {
    if (inPlace || isHostAvailable) return;
    const timer = setTimeout(() => {
      if (!isHostAvailableRef.current) warnMissingHost(target);
    }, 0);
    return () => clearTimeout(timer);
  }, [inPlace, isHostAvailable, target]);

  if (inPlace) {
    return <OverlayContextReset>{children}</OverlayContextReset>;
  }

  if (!isHostAvailable) {
    return null;
  }

  return (
    <TeleportPortal name={name} hostName={target}>
      <OverlayContextReset>{children}</OverlayContextReset>
    </TeleportPortal>
  );
}

// --------------------------------------------------

export type PortalHostProps = {
  /**
   * Name that portals target via `hostName`. Defaults to the provider's
   * default host name, which `HeroUINativeProvider` already mounts.
   */
  name?: string;
};

/**
 * Target for portals. Fills its parent and lets touches through where no
 * portal content is rendered.
 */
export function PortalHost({ name = DEFAULT_PORTAL_HOST }: PortalHostProps) {
  const setNode = useCallback(
    (node: ViewRef | null) => {
      if (!node) {
        return undefined;
      }
      hostNodes.set(name, node);
      return () => {
        if (hostNodes.get(name) === node) {
          hostNodes.delete(name);
        }
      };
    },
    [name]
  );

  return (
    <TeleportPortalHost name={name} style={StyleSheet.absoluteFill}>
      {/* Measures as the host, see `getPortalHostNode` */}
      <View
        ref={setNode}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        collapsable={false}
      />
    </TeleportPortalHost>
  );
}

// --------------------------------------------------

export type PortalScopeProps = Pick<ViewProps, 'style'> & {
  children: React.ReactNode;
};

/**
 * Keeps overlays opened inside it rendered inside it.
 *
 * Wrap the root of a native modal, `formSheet`/`pageSheet` screen or React
 * Native `<Modal>` with it. Dialogs, popovers, menus and selects inside then
 * render into this scope's host instead of the app root: they stay above the
 * modal on every platform, and they are positioned in the modal's coordinate
 * space, so no `offset` workaround is needed.
 */
export function PortalScope({ children, style }: PortalScopeProps) {
  const hostName = `heroui-native-scope-${useId()}`;
  const value = React.useMemo(() => ({ hostName }), [hostName]);

  return (
    <PortalScopeContext.Provider value={value}>
      <View style={[styles.scope, style]}>
        {children}
        <PortalHost name={hostName} />
      </View>
    </PortalScopeContext.Provider>
  );
}

const styles = StyleSheet.create({
  scope: {
    flex: 1,
  },
});
