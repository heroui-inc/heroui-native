/**
 * A part's state, as the values its `data-*` attributes take: a flag
 * (`isSelected` → `selected: true`) or a string (`placement: 'top'`).
 */
export type DataState = Record<string, boolean | string | null | undefined>;

/** `subMenuOpen` → `sub-menu-open` */
type KebabCase<S extends string> = S extends `${infer Head}${infer Tail}`
  ? `${Head extends Lowercase<Head> ? Head : `-${Lowercase<Head>}`}${KebabCase<Tail>}`
  : S;

/** The `data-*` props for a {@link DataState} */
export type DataAttributes<TState extends DataState> = {
  [Key in keyof TState & string as `data-${KebabCase<Key>}`]: [
    TState[Key],
  ] extends [string]
    ? TState[Key]
    : boolean;
};

function toKebabCase(key: string) {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

/**
 * Turns a part's state into its `data-*` props, so the look of each state is
 * a class (`data-[selected=true]:bg-success`, or `data-selected:bg-success`).
 *
 * Every flag comes out as `true` or `false`, never `undefined`: Uniwind
 * matches `data-[x=false]` only against `false`, so an unset flag would match
 * neither state. Strings pass through (`data-[placement=top]:…`).
 *
 * Uniwind has no ancestor variants (`group-data-*`), so every part that styles
 * on a state carries it: compute the attributes once in the root and spread
 * them on each part, after the app's props, so they always tell the truth.
 *
 * @example
 * <MotionView
 *   {...props}
 *   {...toDataAttributes({ selected: isSelected, disabled: isDisabled })}
 * />
 */
export function toDataAttributes<TState extends DataState>(
  state: TState
): DataAttributes<TState> {
  const attributes: Record<string, boolean | string> = {};
  for (const key in state) {
    const value = state[key];
    attributes[`data-${toKebabCase(key)}`] =
      typeof value === 'string' ? value : value === true;
  }
  return attributes as DataAttributes<TState>;
}
