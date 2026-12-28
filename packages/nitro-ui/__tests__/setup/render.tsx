import { PortalProvider } from 'heroui-nitro-teleport';
import {
  GestureRecognizerState,
  LongPressGestureRecognizer,
  PanGestureRecognizer,
  RendererContext,
  useRootContext,
} from 'nitro-ui-renderer';
import { act, render as baseRender, screen, type RenderOptions } from 'nitro-ui-testing-library';
import { Fragment, useContext, useMemo, type ReactElement, type ReactNode } from 'react';
import { Uniwind } from 'uniwind';
import { isPortalRoot, setRootController } from './native';
import type { NativeState } from './views';

/**
 * What an app root gives HeroUI components. The testing library's renderer has no layout and creates
 * portals only for List cells; ours render where they are declared, so queries find their content.
 */
function Providers({ children }: { children: ReactNode }) {
  const base = useContext(RendererContext)!;
  setRootController(useRootContext());

  const renderer = useMemo(
    () => ({
      ...base,
      createPortal: (content: ReactNode, root: { rootView: unknown }, key: string) =>
        isPortalRoot(root.rootView) ? (
          <Fragment key={key}>{content}</Fragment>
        ) : (
          base.createPortal(content, root as never, key)
        ),
      requestPortalLayout: () => {},
      addLayoutListener: () => () => {},
    }),
    [base]
  );

  return (
    <RendererContext.Provider value={renderer as never}>
      <PortalProvider>{children}</PortalProvider>
    </RendererContext.Provider>
  );
}

export function render(element: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return baseRender(element, { ...options, wrapper: Providers });
}

export type Element = NonNullable<ReturnType<typeof screen.queryByText>>;

/** The parent of a text: usually the element a component gives its background to. */
export const box = (text: string) => screen.getByText(text).parent!;

/** Every rendered native view of a type, e.g. `Image`, in tree order. */
export const allOfType = (type: string, inside: Element = screen.container) =>
  inside.queryAll((element) => element.type === type);

/** A theme color in the current color scheme, e.g. `accent`. */
export const themeColor = (name: string) => Uniwind.getCSSVariable(`--color-${name}`);

/** The transform, color and opacity a component set on a native view directly. */
export const nativeState = (element: Element) => {
  const view = element.refValue as { nativeState: NativeState; opacity: number };

  return { ...view.nativeState, opacity: view.opacity };
};

type Recognizer = PanGestureRecognizer | LongPressGestureRecognizer;

/** The closest view with a gesture of the given kind, and that gesture. */
function findGesture<T extends Recognizer>(element: Element, Gesture: new () => T) {
  for (let owner: Element | null = element; owner; owner = owner.parent) {
    const recognizers: unknown[] = [owner.props.gestureRecognizers].flat();
    const gesture = recognizers.find((recognizer) => recognizer instanceof Gesture) as T | undefined;

    if (gesture?.isEnabled) return { gesture, view: owner.refValue as never };
  }

  throw new Error(`No view takes a ${Gesture.name} here.`);
}

/** Drags an element by each distance in turn, measured from the start. The testing library only taps. */
export async function drag(element: Element, ...distances: { x?: number; y?: number }[]) {
  const { gesture, view } = findGesture(element, PanGestureRecognizer);
  const send = (state: GestureRecognizerState, { x = 0, y = 0 } = {}) =>
    act(() => {
      Object.assign(gesture, { state, translation: () => ({ x, y }) });
      gesture.onPan?.(gesture, view);
    });

  await send(GestureRecognizerState.Began);
  for (const distance of distances) await send(GestureRecognizerState.Changed, distance);
  await send(GestureRecognizerState.Ended, distances.at(-1));
}

/** Puts a finger down on an element. The result lifts it, or cancels the press as a scroll does. */
export async function pressDown(element: Element) {
  const { gesture, view } = findGesture(element, LongPressGestureRecognizer);
  const send = (state: GestureRecognizerState) =>
    act(() => {
      Object.assign(gesture, { state });
      gesture.onLongPress?.(gesture, view);
    });

  await send(GestureRecognizerState.Began);

  return {
    lift: () => send(GestureRecognizerState.Ended),
    cancel: () => send(GestureRecognizerState.Cancelled),
  };
}

export { act, device, screen, userEvent, waitFor, within } from 'nitro-ui-testing-library';
