import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useStore } from './tabs.hooks';
import type { TabsValue } from './tabs.types';

type PagerHandle = {
  setPage(index: number): void;
  setPageWithoutAnimation(index: number): void;
};

type Swipe = { idle: boolean; position?: number };

export function usePager(
  keys: readonly string[],
  animated: boolean,
  isDisabled: (key: string) => boolean
) {
  const store = useStore();

  const [initialPage, setInitialPage] = useState(() => {
    const value = store.value.peek();
    return value === undefined ? -1 : keys.indexOf(value);
  });

  const ref = useRef<PagerHandle>(null);
  const nativeIndex = useRef(initialPage);
  const navigation = useRef({ keys, animated });

  const swipe = useRef<Swipe | null>(null);
  const [phase, setPhase] = useState<'dragging' | 'idle' | Swipe>('idle');

  // A mounted pager follows accepted changes imperatively. Only crossing
  // between a matching page and no page changes what React needs to mount.
  const navigate = useCallback((value: TabsValue, animate: boolean) => {
    const index =
      value === undefined ? -1 : navigation.current.keys.indexOf(value);
    const previous = nativeIndex.current;

    if (swipe.current) {
      swipe.current = null;
      setPhase('idle');
    }

    if (previous === index) return;

    nativeIndex.current = index;

    if (previous < 0 || index < 0 || !ref.current) {
      setInitialPage(index);
    }

    if (index < 0 || !ref.current) return;

    if (animate) {
      ref.current.setPage(index);
    } else {
      ref.current.setPageWithoutAnimation(index);
    }
  }, []);

  useLayoutEffect(() => {
    const before = navigation.current.keys;
    navigation.current = { keys, animated };

    if (
      before.length !== keys.length ||
      before.some((key, index) => key !== keys[index])
    ) {
      navigate(store.value.peek(), false);
    }
  }, [store, keys, animated, navigate]);

  useLayoutEffect(() => {
    const subscription = store.value.subscribe((value) => {
      navigate(value, navigation.current.animated);
    });

    navigate(store.value.peek(), false);

    return () => subscription.dispose();
  }, [store, navigate]);

  // A controlled parent publishes its accepted prop in the root layout effect.
  // After that commit, roll back only if the native page is still different.
  useEffect(() => {
    if (typeof phase === 'object' && !swipe.current) {
      navigate(store.value.peek(), false);
    }
  }, [phase, store, navigate]);

  const events = useMemo(() => {
    // Android emits settledPage and idle from separate Compose collectors.
    // A cancelled gesture may emit idle alone.
    function settle(gesture: Swipe) {
      if (!gesture.idle || gesture.position === undefined) return;

      swipe.current = null;
      nativeIndex.current = gesture.position;

      const next = keys[gesture.position];
      if (next !== undefined && !isDisabled(next)) store.setValue(next);

      setPhase(gesture);
    }

    function onPageSelected({
      nativeEvent,
    }: {
      nativeEvent: { position: number };
    }) {
      const gesture = swipe.current;
      if (!gesture || keys[nativeEvent.position] === undefined) return;

      gesture.position = nativeEvent.position;
      settle(gesture);
    }

    function onPageScrollStateChanged({
      nativeEvent: { pageScrollState },
    }: {
      nativeEvent: { pageScrollState: string };
    }) {
      if (pageScrollState === 'dragging') {
        swipe.current = { idle: false };
        setPhase('dragging');
      } else if (pageScrollState === 'idle') {
        const gesture = swipe.current;

        if (!gesture || gesture.position === undefined)
          setPhase((current) => (current === 'dragging' ? 'idle' : current));

        if (gesture) {
          gesture.idle = true;
          settle(gesture);
        }
      }
    }

    return { onPageSelected, onPageScrollStateChanged };
  }, [keys, isDisabled, store]);

  return { ref, initialPage, dragging: phase === 'dragging', ...events };
}
