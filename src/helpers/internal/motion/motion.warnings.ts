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
