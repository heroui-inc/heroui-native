import {
  cloneElement,
  forwardRef,
  isValidElement,
  useLayoutEffect,
  useMemo,
  useRef,
  type ForwardRefExoticComponent,
  type ReactElement,
  type RefAttributes,
  type RefObject,
} from 'react';
import type {
  ImageRef,
  PressableRef,
  RenderState,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';
import type {
  AnyProps,
  ImageHostProps,
  PressableHostProps,
  TextHostProps,
  ViewHostProps,
} from './types';
import { composeRefs, getRenderState, mergeProps } from './utils';

// --------------------------------------------------

const warnedHosts = new Set<string>();

/**
 * Development only: a part needs its ref on the native view (to measure a
 * trigger, to animate it), so warn once per host when `render` returns
 * something that never connects it. In production this is a no-op, not even
 * a hook.
 */
const useRefCheck: (nodeRef: { current: unknown }, name: string) => void =
  __DEV__
    ? (nodeRef, name) => {
        useLayoutEffect(() => {
          if (nodeRef.current == null && !warnedHosts.has(name)) {
            warnedHosts.add(name);
            console.warn(
              `HeroUI Native: the element given to \`render\` did not connect the ref (${name}). ` +
                'Spread the props on it, and make sure its component passes `ref` to a native view.'
            );
          }
        }, [nodeRef, name]);
      }
    : () => {};

// --------------------------------------------------

/**
 * Renders a part through its `render` prop.
 * - a function gets the part's props (the ref included) and its state, and
 *   returns the element: it decides how the props are spread and merged
 * - an element is cloned with the part's props merged into its own (see
 *   {@link mergeProps}); both refs are kept
 *
 * The part's children stay the part's: they arrive in `props.children`, so
 * a part can render its own layers next to the app's content.
 */
function createHost<TProps extends AnyProps, TRef>(name: string) {
  const Host = forwardRef<TRef, AnyProps>((props, forwardedRef) => {
    const { render, ...partProps } = props;

    const isElement = isValidElement(render);
    const elementProps = isElement ? (render.props as AnyProps) : undefined;
    const elementRef = elementProps?.ref as RefObject<TRef | null> | undefined;

    const nodeRef = useRef<TRef | null>(null);
    const ref = useMemo(
      () =>
        __DEV__
          ? composeRefs(forwardedRef, elementRef, nodeRef)
          : forwardedRef && elementRef
            ? composeRefs(forwardedRef, elementRef)
            : (forwardedRef ?? elementRef),
      [forwardedRef, elementRef]
    );

    useRefCheck(nodeRef, name);

    if (typeof render === 'function') {
      return (render as (props: AnyProps, state: RenderState) => ReactElement)(
        ref ? { ...partProps, ref } : partProps,
        getRenderState(partProps)
      );
    }

    if (!isElement) {
      if (__DEV__) {
        console.warn(
          `HeroUI Native: \`render\` takes an element or a function that returns one (${name}).`
        );
      }
      return null;
    }

    return cloneElement(render, {
      ...mergeProps(partProps, elementProps!),
      ref,
    } as AnyProps);
  });

  Host.displayName = `HeroUINative.Primitive.Render.${name}`;

  return Host as unknown as ForwardRefExoticComponent<
    TProps & RefAttributes<TRef>
  >;
}

// --------------------------------------------------

/**
 * The hosts a part switches to when it has a `render` prop: each takes the
 * props of the React Native component it stands for and hands them to
 * `render` instead of rendering that component.
 */
const View = createHost<ViewHostProps, ViewRef>('View');
const Pressable = createHost<PressableHostProps, PressableRef>('Pressable');
const Text = createHost<TextHostProps, TextRef>('Text');
const Image = createHost<ImageHostProps, ImageRef>('Image');

export { Image, Pressable, Text, View };
