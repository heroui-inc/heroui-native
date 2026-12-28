import type { TextProps as NitroTextProps, ViewProps as NitroViewProps } from 'nitro-ui-renderer';

/** NitroUI view props plus `className` (heroui-native classes or any Tailwind utility). */
export type ViewProps = NitroViewProps & { className?: string };

/** NitroUI Text props plus `className`. NitroUI Text children must be strings. */
export type TextProps = Omit<NitroTextProps, 'children'> & {
  className?: string;
  children?: string | number | Array<string | number>;
};
