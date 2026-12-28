import { createContext, useContext, type RefObject } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import type { SliderContextValue } from './slider.types';

export const SliderContext = createContext<SliderContextValue | undefined>(undefined);

/** The enclosing Slider's state. Throws outside one. */
export function useSlider() {
  const context = useContext(SliderContext);
  if (context === undefined) throw new Error('Slider compound components must be rendered inside Slider');
  return context;
}

/** The track's native view: thumbs measure their drag in its coordinates. */
export const SliderTrackContext = createContext<RefObject<ViewRef | null>>({ current: null });
