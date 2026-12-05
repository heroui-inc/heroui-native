/**
 * Shared helpers for unit tests, imported as `test-utils` (Jest alias and
 * tsconfig path). Outside `src`, so they are neither built nor published.
 */
import {
  fireEvent,
  render,
  screen,
  type RenderOptions,
} from '@testing-library/react-native';
import { Profiler, StrictMode, type ReactElement, type ReactNode } from 'react';

export { countSubscribers } from '../src/helpers/internal/utils/signal';

// --------------------------------------------------
// Rendering
// --------------------------------------------------

/**
 * Renders inside `<StrictMode>`: in development React renders twice and
 * runs effects as mount → cleanup → mount, which exposes subscriptions and
 * imperative handles that do not clean up.
 */
export function renderStrict(ui: ReactElement, options?: RenderOptions) {
  return render(<StrictMode>{ui}</StrictMode>, options);
}

/**
 * Both render modes, for `describe.each(renderModes)`: the same behaviour
 * must hold with and without StrictMode.
 */
export const renderModes = [
  ['default', render],
  ['StrictMode', renderStrict],
] as const;

/** Presses the element with `testID`. */
export async function pressByTestId(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

// --------------------------------------------------
// Render counting
// --------------------------------------------------

/**
 * Counts renders per name: call `count(name)` in a component body. In
 * StrictMode a render runs twice; compare names (which components
 * rendered) rather than exact counts there.
 */
export function createRenderCounter() {
  const counts = new Map<string, number>();
  return {
    count(name: string) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
    },
    get: (name: string) => counts.get(name) ?? 0,
    has: (name: string) => counts.has(name),
    /** Names that rendered, sorted. */
    names: () => [...counts.keys()].sort(),
    clear: () => counts.clear(),
  };
}

/**
 * Counts React commits per subtree with `<Profiler>`: unlike a render
 * counter in a child, it also catches the subtree's root re-rendering.
 * One count per commit, also in StrictMode.
 */
export function createCommitCounter() {
  const commits = new Map<string, number>();
  const onRender = (id: string) => {
    commits.set(id, (commits.get(id) ?? 0) + 1);
  };
  return {
    onRender,
    /** Subtree ids that committed, sorted. */
    ids: () => [...commits.keys()].sort(),
    get: (id: string) => commits.get(id) ?? 0,
    get size() {
      return commits.size;
    },
    clear: () => commits.clear(),
  };
}

export type CommitCounter = ReturnType<typeof createCommitCounter>;

/** Wraps `children` in a `<Profiler>` reporting to `counter` as `id`. */
export function Committed({
  id,
  counter,
  children,
}: {
  id: string;
  counter: CommitCounter;
  children: ReactNode;
}) {
  return (
    <Profiler id={id} onRender={counter.onRender}>
      {children}
    </Profiler>
  );
}
