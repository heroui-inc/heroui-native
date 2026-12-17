import type { ReadonlySignal, Subscription } from '@heroui-native/signals';
import { hasSubscribers } from '@heroui-native/signals/tracking';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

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
  publish?(next: T): void;
};

function observe<T>(
  source: Source<T> | undefined,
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
    target.publish?.(next);
  }

  function dispose() {
    value?.dispose();
    value = undefined;
    releaseDependencies();
  }

  function resume() {
    hidden = pending = false;
    if (source && !value) value = source.subscribe(publish);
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
 * Pass an inherited binding separately to preserve the original props.
 * The store checks the rendered view against the sources during commit.
 */
export function useBindingEffect<
  T,
  Props extends { bind?: Source<T> },
  Secondary extends Dependencies | undefined,
  View,
>(
  target: Target<T> & {
    publish(next: T): void;
    commit(
      props: Props,
      secondary: Secondary,
      view: View,
      snapshot?: View,
      source?: Props['bind']
    ): void;
  },
  props: Props,
  secondary: Secondary,
  view: View,
  snapshot?: View,
  source: Props['bind'] = props.bind
) {
  useObservation(target, props, secondary, view, snapshot, source);
}

// With a primary value, its presence owns the lifetime of all secondary
// sources. A snapshot has no value props and watches just its dependencies.
function useObservation<
  T,
  Props,
  Binding extends Source<T> | undefined,
  Secondary extends Dependencies | undefined,
  View,
>(
  target:
    | (Target<T> & {
        commit(
          props: Props,
          secondary: Secondary,
          view: View,
          snapshot?: View,
          source?: Binding
        ): void;
      })
    | undefined,
  props: Props,
  secondary: Secondary,
  view: View,
  snapshot: View | undefined,
  source: Binding
) {
  const active = useRef<ReturnType<typeof observe<T>> | undefined>(undefined);

  useLayoutEffect(() => {
    let binding = active.current;

    if (!target || (props && !source)) {
      if (binding) {
        binding.dispose();
        active.current = undefined;
      }

      // Plain inputs still need their latest committed value and callbacks.
      target?.commit(props, secondary, view, snapshot);
      return;
    }

    if (
      !binding ||
      binding.source !== source ||
      binding.secondary !== secondary ||
      binding.target !== target
    ) {
      binding?.dispose();
      active.current = binding = observe(source, secondary, target);
    }

    try {
      binding.resume();
      target.commit(props, secondary, view, snapshot, source);
    } catch (error) {
      binding.dispose();
      throw error;
    }

    return binding.pause;
  });

  // Suspense runs layout cleanup on hide. Passive cleanup owns unmount.
  useEffect(() => () => active.current?.dispose(), []);
}

type Select<S, View> = (sources: S, previous: View | undefined) => View;

function createSnapshot<S extends Dependencies, View extends object>(
  sources: S,
  select: Select<S, View>,
  setSnapshot: (view: View | undefined) => void
) {
  let current: View | undefined;
  let stale: View | undefined;
  function sync() {
    const next = select(sources, current);
    if (current === next) return false;
    current = next;
    setSnapshot(stale === next ? undefined : next);
    return true;
  }

  return {
    sync,
    commit(
      _props: undefined,
      _sources: S | undefined,
      rendered: View | undefined,
      snapshot: View | undefined
    ) {
      // Switching sources can render a new value while React retains the
      // previous source's snapshot. Invalidate it if that value recurs.
      stale = snapshot === rendered ? undefined : snapshot;
      current = rendered;
      sync();
    },
  };
}

/** Observe optional dependencies together. Return the previous snapshot
 * from select when its values are unchanged. */
export function useBindingSnapshot<S extends Dependencies, View extends object>(
  sources: S | undefined,
  select: Select<S, View>
) {
  const [snapshot, setSnapshot] = useState<View>();
  const target = useMemo(
    () => sources && createSnapshot(sources, select, setSnapshot),
    [sources, select]
  );
  const view = sources && select(sources, snapshot);
  useObservation(target, undefined, sources, view, snapshot, undefined);
  return view;
}
