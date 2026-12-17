import type { ReadonlySignal, Subscription } from '@heroui-native/signals';
import { hasSubscribers } from '@heroui-native/signals/tracking';
import { useEffect, useLayoutEffect, useRef } from 'react';

type Source<T> = {
  subscribe(listener: (value: T) => void): Subscription;
};

type ChangeSource = { subscribe(notify: () => void): Subscription };

type Dependencies = Record<string, ChangeSource | undefined>;

type Target<T> = {
  /** Return true when a new view has been scheduled. */
  sync(): boolean;
  /** Optional stream for listeners that need every accepted value. */
  readonly events?: ReadonlySignal<T> | undefined;
  publish(next: T): void;
};

function observe<T>(
  source: Source<T>,
  secondary: Dependencies | undefined,
  target: Target<T>
) {
  let hidden = false;
  let pending = false;
  let value: Subscription | undefined;
  let others: Subscription[] | undefined;

  function releaseDependencies() {
    if (!others) return;
    for (let i = 0; i < others.length; i++) others[i]?.dispose();
    others = undefined;
  }

  function sync() {
    if (!pending) {
      if (!target.sync() || !hidden) return;
      // One pending render reads both sources on reveal.
      pending = true;
      releaseDependencies();
    }
    if (!target.events || !hasSubscribers(target.events)) dispose();
  }

  function publish(next: T) {
    sync();
    target.publish(next);
  }

  function dispose() {
    value?.dispose();
    value = undefined;
    releaseDependencies();
  }

  function resume() {
    hidden = pending = false;
    if (!value) value = source.subscribe(publish);
    if (!secondary || others) return;
    others = [];
    for (const key in secondary) {
      const dependency = secondary[key];
      if (dependency) others.push(dependency.subscribe(sync));
    }
  }

  return {
    source,
    secondary,
    target,
    resume,
    dispose,
    pause() {
      hidden = true;
    },
  };
}

/**
 * Keep a store attached to the committed binding through a Suspense hide.
 * The store checks the rendered view against the sources during commit.
 */
export function useBindingEffect<
  T,
  Props extends { bind?: Source<T> },
  Secondary extends Dependencies | undefined,
  View,
>(
  target: Target<T> & {
    commit(props: Props, secondary: Secondary, view: View): void;
  },
  props: Props,
  secondary: Secondary,
  view: View
) {
  const source = props.bind;
  const active = useRef<ReturnType<typeof observe<T>> | undefined>(undefined);
  useLayoutEffect(() => {
    let binding = active.current;
    if (
      binding &&
      (binding.source !== source ||
        binding.secondary !== secondary ||
        binding.target !== target)
    ) {
      binding.dispose();
      active.current = binding = undefined;
    }
    if (source && !binding) {
      active.current = binding = observe(source, secondary, target);
    }
    try {
      binding?.resume();
      target.commit(props, secondary, view);
    } catch (error) {
      binding?.dispose();
      throw error;
    }
    return binding?.pause;
  });
  // Suspense runs layout cleanup on hide. Passive cleanup owns unmount.
  useEffect(() => () => active.current?.dispose(), []);
}
