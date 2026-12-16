import { externalStore, usePropStore } from '@heroui-native/react-store';
import { batch, signal } from '@heroui-native/signals';
import { useCallback, useLayoutEffect, useSyncExternalStore } from 'react';
import type { LayoutChangeEvent, ViewProps } from 'react-native';
import { useFormField } from '../../helpers/internal/contexts';
import { createContext } from '../../helpers/internal/utils';

type Padding = { paddingStart?: number; paddingEnd?: number };

const subscribeToNothing = () => () => {};
const getUndefined = () => undefined;

function useRoot(localIsDisabled?: boolean) {
  const formField = useFormField();
  const isDisabled = localIsDisabled ?? formField?.isDisabled ?? false;

  return usePropStore(
    { isDisabled },
    (initial) => {
      const props = { isDisabled: signal(initial.isDisabled) };
      const padding = signal<Padding | undefined>(undefined);

      function setWidth(key: keyof Padding, width: number) {
        const previous = padding.peek();
        const next = width > 0 ? width : undefined;

        if (previous?.[key] === next) return;

        const updated = { ...previous, [key]: next };
        padding.set(
          updated.paddingStart || updated.paddingEnd ? updated : undefined
        );
      }

      return {
        props,
        store: {
          disabled: externalStore(props.isDisabled),
          padding: externalStore(padding),
          setWidth,
        },
      };
    },
    batch
  );
}

const [StoreProvider, useStore] = createContext<ReturnType<typeof useRoot>>({
  name: 'InputGroupContext',
  strict: false,
});

function useDisabled(source?: ReturnType<typeof useRoot>['disabled']) {
  return useSyncExternalStore(
    source?.subscribe ?? subscribeToNothing,
    source?.get ?? getUndefined,
    source?.get ?? getUndefined
  );
}

function useDecorator(
  side: 'prefix' | 'suffix',
  onLayoutProp: ViewProps['onLayout']
) {
  const store = useStore();
  const formField = useFormField();
  const isDisabled =
    useDisabled(store?.disabled) ?? formField?.isDisabled ?? false;
  const key = side === 'prefix' ? 'paddingStart' : 'paddingEnd';

  useLayoutEffect(() => {
    if (!store) return;
    return () => store.setWidth(key, 0);
  }, [store, key]);

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      store?.setWidth(key, event.nativeEvent.layout.width);
      onLayoutProp?.(event);
    },
    [store, key, onLayoutProp]
  );

  return { isDisabled, onLayout };
}

function useInput(localIsDisabled?: boolean) {
  const store = useStore();
  const inherited = useDisabled(
    localIsDisabled === undefined ? store?.disabled : undefined
  );
  const source = store?.padding;
  const padding = useSyncExternalStore(
    source?.subscribe ?? subscribeToNothing,
    source?.get ?? getUndefined,
    source?.get ?? getUndefined
  );

  return { isDisabled: localIsDisabled ?? inherited, padding };
}

export { StoreProvider, useDecorator, useInput, useRoot, useStore };
