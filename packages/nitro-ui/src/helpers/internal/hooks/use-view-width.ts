import { useContext, useLayoutEffect, type RefObject } from 'react';
import { type ViewRef } from 'nitro-ui-renderer';
import { RendererContext } from '../renderer-context';

/**
 * Reports a view's laid-out width whenever it changes, like React Native's `onLayout`
 * (NitroUI has none): the renderer calls its layout listeners after every layout pass.
 */
export function useViewWidth(view: RefObject<ViewRef | null>, onWidth: ((width: number) => void) | undefined) {
  const renderer = useContext(RendererContext);
  useLayoutEffect(() => {
    if (renderer === undefined || onWidth === undefined) return undefined;
    let last = -1;
    const measure = () => {
      const current = view.current;
      if (current === null) return;
      const { width } = current.getFrame();
      if (width === last) return;
      last = width;
      onWidth(width);
    };
    measure();
    return renderer.addLayoutListener(measure);
  }, [renderer, view, onWidth]);
}
