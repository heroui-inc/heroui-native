/**
 * Tailwind timing utilities, with or without variants:
 * `duration-300`, `data-[pressed=true]:ease-out`, `transition-none`…
 */
const TIMING_CLASS = /^(?:.*:)?(?:duration|ease|delay|transition)(?:-|$)/;

/**
 * Uniwind state variants. Uniwind matches them against native component
 * state, which a Motion component does not receive, so they never apply.
 */
const STATE_VARIANT = /(?:^|:)(active|focus|disabled):/;

const STATE_VARIANT_HINT: Record<string, string> = {
  active: 'data-[pressed=true]:',
  disabled: 'data-[disabled=true]:',
  focus: 'a data attribute of the part',
};

const checkedClassNames = new Set<string>();
const warned = new Set<string>();

function warnOnce(key: string, message: string) {
  if (!warned.has(key)) {
    warned.add(key);
    console.warn(`[HeroUI Native] ${message}`);
  }
}

/**
 * Warns in development about classes that silently do nothing on a Motion
 * component: timing utilities (timing belongs in `animation`) and Uniwind
 * state variants (states are data attributes). Checks every className once.
 */
export function warnAboutIneffectiveClasses(className: unknown) {
  if (typeof className !== 'string' || checkedClassNames.has(className)) {
    return;
  }
  checkedClassNames.add(className);

  const tokens = className.split(/\s+/);

  const timingClasses = tokens.filter((token) => TIMING_CLASS.test(token));
  if (timingClasses.length > 0) {
    warnOnce(
      `timing:${timingClasses.join(' ')}`,
      `${timingClasses.join(', ')} has no effect here. Set the timing with ` +
        'the `animation` prop, e.g. animation={{ duration: 300 }} or ' +
        'animation={{ backgroundColor: { duration: 300 } }}.'
    );
  }

  for (const token of tokens) {
    const variant = STATE_VARIANT.exec(token)?.[1];
    if (variant) {
      warnOnce(
        `variant:${token}`,
        `${token} has no effect here: \`${variant}:\` is not applied to ` +
          `HeroUI parts. Use ${STATE_VARIANT_HINT[variant]} instead.`
      );
    }
  }
}

// --------------------------------------------------
// Timings that can't do anything

/**
 * The properties an `animation` prop names with a timing (or `true`), per
 * transition style built from it. Development only.
 */
const namedProperties = new WeakMap<object, readonly string[]>();

/**
 * Records which properties `animation` named for the transition style built
 * from it, so the part can check them against its style once mounted.
 */
export function recordNamedProperties(
  transition: object,
  animation: Record<string, unknown>,
  properties: ReadonlySet<string>
) {
  const named = Object.keys(animation).filter(
    (key) => properties.has(key) && animation[key] !== false
  );
  if (named.length > 0) {
    namedProperties.set(transition, named);
  }
}

/** Whether `animation` named any property for this transition style */
export function hasNamedProperties(transition: object | undefined) {
  return transition !== undefined && namedProperties.has(transition);
}

/** Longhands that stand in for a property (`border-x-success` for `borderColor`) */
const FAMILIES: RegExp[] = [
  /^border\w*Color$/,
  /^border\w*Radius$/,
  /^border\w*Width$/,
  /^margin/,
  /^padding/,
  /^(?:shadow\w*|boxShadow|elevation)$/,
];

/**
 * Properties a state can bring in from nothing: with no value, Reanimated
 * animates from the identity (no transform, full opacity). Library CSS also
 * leaves them out: Uniwind drops `rotate-0`, so a chevron's collapsed state
 * has no transform at all and still turns smoothly.
 */
const IDENTITY_DEFAULTS = new Set(['transform', 'opacity']);

function hasValue(style: Record<string, unknown>, property: string) {
  if (IDENTITY_DEFAULTS.has(property) || style[property] !== undefined) {
    return true;
  }
  const family = FAMILIES.find((pattern) => pattern.test(property));
  return family !== undefined
    ? Object.keys(style).some(
        (key) => family.test(key) && style[key] !== undefined
      )
    : false;
}

/**
 * Warns in development when `animation` times a property the part's style
 * never sets. A timing only times a change that className (or the part)
 * makes: with no value in the current style there is nothing to animate,
 * either because nothing changes it or because it appears from nothing.
 *
 * @param transition the part's transition style, as `useMotionTransition` built it
 * @param style the part's current style: library, className, resolved and app values
 * @param appWorkletProperties properties the app animates with its own worklet
 */
export function warnAboutIneffectiveTimings(
  transition: object | undefined,
  style: Record<string, unknown>,
  appWorkletProperties: readonly string[],
  className: unknown
) {
  const named = transition ? namedProperties.get(transition) : undefined;
  if (!named) {
    return;
  }
  for (const property of named) {
    if (appWorkletProperties.includes(property) || hasValue(style, property)) {
      continue;
    }
    const where =
      typeof className === 'string' && className.trim()
        ? ` (className "${className.trim()}")`
        : '';
    warnOnce(
      `timing-without-value:${property}:${String(className)}`,
      `animation.${property} has no effect on this part${where}: its ` +
        `style has no ${property}. A timing only times a change your ` +
        'className makes: set the property in className, in the base ' +
        'state too, e.g. "border-transparent ' +
        'data-[selected=true]:border-success" for borderColor.'
    );
  }
}
