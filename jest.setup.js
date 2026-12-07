/* global jest */

/**
 * react-native-teleport ships native views, so tests use this JS stand-in.
 * `Portal` renders its children in place (the React tree continuity teleport
 * guarantees) inside a marker view that records the target host. Hosts
 * register on mount so `usePortal().isHostAvailable` behaves like the real
 * registry. The upstream `react-native-teleport/jest` mock has no
 * `isHostAvailable`, which the library relies on.
 */
jest.mock('react-native-teleport', () => {
  const React = require('react');
  const { View } = require('react-native');

  const hosts = new Map();
  const listeners = new Set();
  const emit = () => listeners.forEach((listener) => listener());

  function useHosts() {
    return React.useSyncExternalStore(
      (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      () => hosts.size
    );
  }

  function PortalHost({ name }) {
    React.useLayoutEffect(() => {
      hosts.set(name, (hosts.get(name) ?? 0) + 1);
      emit();
      return () => {
        const count = (hosts.get(name) ?? 1) - 1;
        if (count <= 0) hosts.delete(name);
        else hosts.set(name, count);
        emit();
      };
    }, [name]);
    return React.createElement(View, { testID: `teleport-host:${name}` });
  }

  function Portal({ hostName, name, children }) {
    return React.createElement(
      View,
      { testID: `teleport-portal:${hostName ?? 'inline'}:${name ?? ''}` },
      children
    );
  }

  function usePortal(hostName = 'root') {
    useHosts();
    return { isHostAvailable: hosts.has(hostName), removePortal: jest.fn() };
  }

  function PortalProvider({ children }) {
    return React.createElement(
      React.Fragment,
      null,
      children,
      React.createElement(PortalHost, { name: 'root' })
    );
  }

  return { Portal, PortalHost, PortalProvider, usePortal };
});
