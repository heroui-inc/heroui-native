import { createScope, type Scope } from '@heroui-native/store-core';
import { useEffect } from 'react';
/** Use a stable setup callback to keep subscriptions across renders. */
export function useScopeEffect(setup: Parameters<Scope['run']>[0]) {
  useEffect(() => {
    const scope = createScope();
    scope.run(setup);
    return () => scope.dispose();
  }, [setup]);
}
