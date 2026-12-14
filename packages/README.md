# Local signal store packages

These private, source-only packages are linked from the root `devDependencies`
with Yarn 3 `portal:` dependencies. They are not workspaces, library exports,
or dependencies of published HeroUI components. Their entry points re-export
the implementation from `src/helpers/internal/store-core` and `store-react`.
Library code uses relative imports there so Bob bundles the same graph that
the package tests exercise. Install from the repository root with Yarn.

- [Store core](./store-core/README.md) — how reads build the dependency
  graph, when updates propagate, and how to choose between independent
  subscriptions, groups and scopes. No React dependency.
- [React integration](./store-react/README.md) — when to use `externalStore`,
  `useTracked` or `observer`, how render and commit differ, and how to
  synchronize props and clean up listeners.

```tsx
import { signal } from '@heroui-native/store-core';
import { useTracked } from '@heroui-native/store-react';
import { Text } from 'react-native';

const count = signal(0);

function Counter() {
  const value = useTracked(() => count.get());
  return <Text>{value}</Text>;
}
```

Run from the root with installed dependencies:

```sh
npm run test:store-core
npm run test:store-react
npm run typecheck:stores
```

Core tests run in Node. React tests use the React Native Jest preset. Both
packages also have their own `test` and `typecheck` scripts.
