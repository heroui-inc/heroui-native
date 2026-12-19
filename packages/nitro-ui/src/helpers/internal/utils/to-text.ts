import type { TextProps } from '../types';

/** NitroUI Text children must be strings. */
export function toText(children: TextProps['children']): string | string[] | undefined {
  if (children === undefined) return undefined;
  if (Array.isArray(children)) return children.map(String);
  return String(children);
}
