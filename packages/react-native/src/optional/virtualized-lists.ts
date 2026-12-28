import type { ReactNode } from 'react';

type VirtualizedListsModule = {
  /** Resets React Native's nested-list context; used by portal-like components */
  VirtualizedListContextResetter?: (props: {
    children: ReactNode;
  }) => ReactNode;
};

let VirtualizedListsPackage: VirtualizedListsModule | undefined;

try {
  const pkg = require('@react-native/virtualized-lists');
  // The package is an ES module with a default export
  VirtualizedListsPackage = pkg?.default ?? pkg;
} catch (_error) {
  /* installed with react-native; loaded optionally so the library does not
     declare it as a dependency */
}

export default VirtualizedListsPackage;
