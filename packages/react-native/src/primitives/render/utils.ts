import { type PressableStateCallbackType } from 'react-native';
import type { RenderState } from '../../helpers/internal/types';
import type { AnyProps, Style } from './types';

// --------------------------------------------------

/**
 * A ref in any of its forms. Described by shape, not with React's `Ref`
 * type, so refs typed by another copy of `@types/react` still fit.
 */
type PossibleRef<T> =
  | ((node: T | null) => unknown)
  | { current: T | null }
  | null
  | undefined;

function setRef<T>(ref: PossibleRef<T>, node: T | null): unknown {
  if (typeof ref === 'function') {
    return ref(node);
  }
  if (ref != null) {
    ref.current = node;
  }
  return undefined;
}

/**
 * One ref callback for several refs. A ref callback that returns a cleanup
 * function (React 19) gets its cleanup called; the others are set to `null`.
 */
export function composeRefs<T>(...refs: PossibleRef<T>[]) {
  return (node: T | null): void | (() => void) => {
    const cleanups = refs.map((ref) => setRef(ref, node));

    if (!cleanups.some((cleanup) => typeof cleanup === 'function')) {
      return undefined;
    }

    return () => {
      cleanups.forEach((cleanup, index) => {
        if (typeof cleanup === 'function') {
          cleanup();
        } else {
          setRef(refs[index], null);
        }
      });
    };
  };
}

// --------------------------------------------------

/**
 * Merges a part's props with the props of the element that replaces it.
 * - event handlers (`on*`): both run, the element's first
 * - `style`: both apply, the element's values win
 * - `className`: joined, the part's first
 * - anything else: the element's value wins
 *
 * @param partProps - What the part passes to its element
 * @param elementProps - The props of the element given to `render`
 */
export function mergeProps(partProps: AnyProps, elementProps: AnyProps) {
  const overrideProps = { ...elementProps };

  for (const propName in elementProps) {
    const partPropValue = partProps[propName];
    const elementPropValue = elementProps[propName];

    const isHandler = /^on[A-Z]/.test(propName);
    if (isHandler) {
      if (partPropValue && elementPropValue) {
        overrideProps[propName] = (...args: unknown[]) => {
          elementPropValue(...args);
          partPropValue(...args);
        };
      } else if (partPropValue) {
        overrideProps[propName] = partPropValue;
      }
    } else if (propName === 'style') {
      overrideProps[propName] = combineStyles(partPropValue, elementPropValue);
    } else if (propName === 'className') {
      overrideProps[propName] = [partPropValue, elementPropValue]
        .filter(Boolean)
        .join(' ');
    }
  }

  return { ...partProps, ...overrideProps };
}

// --------------------------------------------------

/**
 * Combines the part's style and the element's into a style array.
 *
 * Returns a style array instead of flattening via StyleSheet.flatten,
 * because flatten deep-copies style objects into plain objects, which
 * destroys Reanimated animated style bindings (useAnimatedStyle / SharedValues).
 * React Native natively handles nested style arrays, so an array is safe here.
 */
function combineStyles(partStyle?: Style, elementStyle?: Style) {
  if (typeof partStyle === 'function' && typeof elementStyle === 'function') {
    return (state: PressableStateCallbackType) => {
      return [partStyle(state), elementStyle(state)];
    };
  }
  if (typeof partStyle === 'function') {
    return (state: PressableStateCallbackType) => {
      return elementStyle ? [partStyle(state), elementStyle] : partStyle(state);
    };
  }
  if (typeof elementStyle === 'function') {
    return (state: PressableStateCallbackType) => {
      return partStyle ? [partStyle, elementStyle(state)] : elementStyle(state);
    };
  }

  if (!partStyle) return elementStyle;
  if (!elementStyle) return partStyle;
  return [partStyle, elementStyle];
}

// --------------------------------------------------

const DATA_PREFIX = 'data-';

/** `sub-menu-open` → `SubMenuOpen` */
function toPascalCase(name: string) {
  return name.replace(/(^|-)([a-z])/g, (_match, _dash, letter: string) =>
    letter.toUpperCase()
  );
}

/**
 * A part's state, read from the `data-*` attributes it carries: the flag
 * `data-selected` becomes `isSelected`, a string attribute keeps its name in
 * camelCase (`data-side="top"` → `side: 'top'`). So the state a `render`
 * function gets is always the state the part's classes see.
 */
export function getRenderState(props: AnyProps): RenderState {
  const state: Record<string, boolean | string> = {};

  for (const propName in props) {
    if (!propName.startsWith(DATA_PREFIX)) continue;

    const value = props[propName];
    const name = toPascalCase(propName.slice(DATA_PREFIX.length));

    if (typeof value === 'boolean') {
      state[`is${name}`] = value;
    } else if (typeof value === 'string') {
      state[name.charAt(0).toLowerCase() + name.slice(1)] = value;
    }
  }

  return state as RenderState;
}
