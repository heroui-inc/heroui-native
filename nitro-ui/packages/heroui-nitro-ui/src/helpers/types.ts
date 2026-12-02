import type { TextProps as NitroTextProps, ViewProps as NitroViewProps } from 'nitro-ui-renderer';

/** NitroUI view props plus `className` (heroui-native classes or any Tailwind utility). */
export type ViewProps = NitroViewProps & { className?: string };

export type TextProps = Omit<NitroTextProps, 'children'> & {
  className?: string;
  children?: string | number | Array<string | number>;
};

/** NitroUI Text children must be strings. */
export function toText(children: TextProps['children']): string | string[] | undefined {
  if (children === undefined) return undefined;
  if (Array.isArray(children)) return children.map(String);
  return String(children);
}
