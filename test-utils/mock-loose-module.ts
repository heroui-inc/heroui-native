/**
 * A stand-in for a native module, good enough to render through: hooks
 * return an inert value, components render their children, presets and
 * builders return themselves, everything else is a no-op.
 */
export function mockLooseModule(overrides: Record<string, unknown> = {}) {
  const React = require('react');
  const RN = require('react-native');
  const noop = () => {};
  // What React reads off a component type: a builder must not answer these
  const reactStatics = [
    'then',
    '$$typeof',
    'contextTypes',
    'contextType',
    'childContextTypes',
    'getDerivedStateFromProps',
    'getDerivedStateFromError',
    'defaultProps',
    'displayName',
    'propTypes',
    'render',
  ];
  const shared = (value: unknown) => ({
    value,
    get: () => value,
    set: noop,
    modify: noop,
    addListener: noop,
    removeListener: noop,
  });
  // A preset, a gesture, an easing: every call returns the builder, and it
  // renders its children when used as a component
  const builder: any = new Proxy(function () {}, {
    get: (_target, key) =>
      typeof key !== 'string' || reactStatics.includes(key)
        ? undefined
        : () => builder,
    apply: (_target, _self, args) => {
      const props = args[0];
      const isProps =
        props !== null && typeof props === 'object' && !Array.isArray(props);
      // Called as a component: render the children
      return isProps
        ? React.createElement(React.Fragment, null, props.children)
        : builder;
    },
    construct: () => builder,
  });
  const PassThrough = React.forwardRef(
    (props: { children?: unknown }, ref: unknown) =>
      React.createElement(RN.View, { ...props, ref })
  );
  const api: Record<string, unknown> = { __esModule: true, ...overrides };
  const module: any = new Proxy(api, {
    get(target, key) {
      if (key in target) return target[key as string];
      if (key === 'default') return module;
      if (typeof key !== 'string') return undefined;
      if (/^use[A-Z]/.test(key)) return () => shared(0);
      if (
        /(View|Provider|Detector|Sheet|Svg|Path|Circle|Rect|G|Defs|Stop|Gradient|Mask)$/.test(
          key
        )
      ) {
        return PassThrough;
      }
      if (/^[A-Z]/.test(key)) return builder;
      return noop;
    },
  });
  return module;
}
