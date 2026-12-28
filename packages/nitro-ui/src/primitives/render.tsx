import { Image, View, type ImageProps, type ViewRef } from 'nitro-ui-renderer';
import { cloneElement, isValidElement, type ReactElement, type ReactNode, type Ref } from 'react';
import { HeroText } from '../helpers/internal/components/hero-text';
import type { TextProps, ViewProps } from '../helpers/internal/types';
import { usePress, type UsePressOptions } from './use-press';

// heroui-native v2's `render` prop (src/primitives/render), for NitroUI.

/**
 * A part's state, as a `render` function gets it: the flags that part has (`isOpen` on a
 * trigger, `isPressed` on a pressable); a flag the part doesn't have is `undefined`.
 */
export interface RenderState {
  readonly isPressed?: boolean;
  readonly isSelected?: boolean;
  readonly isOpen?: boolean;
  readonly isExpanded?: boolean;
  readonly isDisabled?: boolean;
  readonly isInvalid?: boolean;
  readonly [key: string]: boolean | string | undefined;
}

/**
 * A function for the `render` prop: it gets the props the part would give its own element (the
 * ref included) and the part's state, and returns the element to render instead. Spread the
 * props on it.
 */
export type RenderFunction<Props, State = RenderState> = (props: Props, state: State) => ReactElement;

/**
 * Replaces the element a part renders.
 * - an element: the part's props are merged into it (handlers both run, `className` is joined,
 *   `style` and `layout` are combined, anything else the element wins)
 * - a function: you get the props and the state and spread them yourself
 *
 * The part's children stay on the part.
 */
export type RenderProp<Props, State = RenderState> = ReactElement | RenderFunction<Props, State>;

type AnyProps = Record<string, any>;

/** One ref callback for several refs. */
export function composeRefs<T>(...refs: (Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as { current: T | null }).current = node;
    }
  };
}

/**
 * Merges a part's props with the props of the element that replaces it.
 * - event handlers (`on*`): both run, the element's first
 * - `style`, `layout`: both apply, the element's values win
 * - `className`: joined, the part's first
 * - anything else: the element's value wins
 */
export function mergeProps(partProps: AnyProps, elementProps: AnyProps) {
  const merged: AnyProps = { ...partProps, ...elementProps };
  for (const name in elementProps) {
    const partValue = partProps[name];
    const elementValue = elementProps[name];
    if (partValue === undefined || elementValue === undefined) {
      merged[name] = elementValue ?? partValue;
    } else if (/^on[A-Z]/.test(name) && typeof partValue === 'function' && typeof elementValue === 'function') {
      merged[name] = (...args: unknown[]) => {
        elementValue(...args);
        partValue(...args);
      };
    } else if (name === 'style' || name === 'layout') {
      merged[name] = { ...partValue, ...elementValue };
    } else if (name === 'className') {
      merged[name] = [partValue, elementValue].filter(Boolean).join(' ');
    }
  }
  return merged;
}

/**
 * Renders a part through its `render` prop: a function gets the part's props and state; an
 * element is cloned with the part's props merged into its own, both refs kept.
 */
export function renderElement<Props extends AnyProps>(
  render: RenderProp<Props, any>,
  props: Props,
  state: object = {}
): ReactElement | null {
  if (typeof render === 'function') return render(props, state as RenderState);
  if (!isValidElement(render)) {
    if (__DEV__) console.warn('HeroUI Nitro: `render` takes an element or a function that returns one.');
    return null;
  }
  const elementProps = render.props as AnyProps;
  return cloneElement(render, {
    ...mergeProps(props, elementProps),
    ref: composeRefs(props.ref, elementProps.ref),
  } as AnyProps);
}

// --------------------------------------------------

/** What a part hands a host: the `render` prop and, for a `render` function, the part's state. */
interface HostProps<Props> {
  /** Replaces the element the part renders. See {@link RenderProp}. */
  render?: RenderProp<Props>;
  /** The state a `render` function gets: the part's flags (any object, e.g. a part's own state type). */
  renderState?: object;
}

/** The props a View part hands to `render`. */
export type RenderViewProps = ViewProps & { ref?: Ref<ViewRef>; children?: ReactNode };

/** The props a Text part hands to `render`. */
export type RenderTextProps = TextProps;

/** The props an Image part hands to `render`. */
export type RenderImageProps = ImageProps & { className?: string };

/** The props a pressable part hands to `render`: those of a Button (`onPress`, `isDisabled`…). */
export interface PressableProps extends ViewProps, Omit<UsePressOptions, 'scale'> {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /** Scale while pressed; `false` turns it off. @default 0.985 */
  pressScale?: number | false;
}

function RenderView({ render, renderState, ...props }: RenderViewProps & HostProps<RenderViewProps>) {
  if (render) return renderElement(render, props, renderState);
  return <View {...props} />;
}

function RenderText({ render, renderState, ...props }: RenderTextProps & HostProps<RenderTextProps>) {
  if (render) return renderElement(render, props, renderState);
  return <HeroText {...props} />;
}

function RenderImage({ render, renderState, ...props }: RenderImageProps & HostProps<RenderImageProps>) {
  if (render) return renderElement(render, props, renderState);
  return <Image {...props} />;
}

/**
 * NitroUI has no Pressable: a View with `usePress`. The props it hands `render` are press props,
 * which a Button (or another pressable) takes as they are.
 */
function RenderPressable({ render, renderState, ...props }: PressableProps & HostProps<PressableProps>) {
  if (render) return renderElement(render, props, renderState);
  return <PressableView {...props} />;
}

function PressableView({ onPress, onPressIn, onPressOut, isDisabled, pressScale, ...rest }: PressableProps) {
  const gestureRecognizers = usePress({ onPress, onPressIn, onPressOut, isDisabled, scale: pressScale });
  return <View gestureRecognizers={gestureRecognizers} {...rest} />;
}

RenderView.displayName = 'HeroUINitro.Render.View';
RenderText.displayName = 'HeroUINitro.Render.Text';
RenderImage.displayName = 'HeroUINitro.Render.Image';
RenderPressable.displayName = 'HeroUINitro.Render.Pressable';

/**
 * The hosts a part renders, one per element kind. Without `render` each renders its element
 * (View, the slot Text, Image, a pressable View); with `render` it hands the props to it.
 */
export const Render = {
  View: RenderView,
  Text: RenderText,
  Image: RenderImage,
  Pressable: RenderPressable,
};
