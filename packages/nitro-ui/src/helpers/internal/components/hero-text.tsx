import { Text as NitroText, type TextProps as NitroTextProps } from 'nitro-ui-renderer';
import { useResolveClassNames } from 'uniwind';
import { cn, getRegisteredFont } from '../../external/utils';
import type { TextProps } from '../types';
import { toText } from '../utils';

/**
 * Unstyled text for component slots (labels, titles), like heroui-native's internal
 * HeroText. Slot BEM classes set color and size, so no utility defaults are added:
 * Tailwind utilities would override `@layer components` classes.
 *
 * `hero-text` is the same base-layer class heroui-native uses for the default font.
 * The resolved `fontFamily` (e.g. `Inter-Medium` from `--font-medium`) is mapped to a
 * face registered with `registerFonts`; unregistered names fall back to the system font.
 *
 * `iosRenderer="label"` is NitroUI's default. Setting it turns off a development hint that would
 * otherwise blame the app for text our components render. An app can still pass `core-text`.
 */
export function HeroText({ children, className, font, ...rest }: TextProps) {
  const classNames = cn('hero-text', className) ?? 'hero-text';
  const { fontFamily } = useResolveClassNames(classNames) as { fontFamily?: unknown };
  return (
    // `rest` is still one branch of NitroUI's `iosRenderer` union; TypeScript loses which one in the spread.
    <NitroText
      iosRenderer="label"
      {...(rest as NitroTextProps)}
      className={classNames}
      font={font ?? getRegisteredFont(fontFamily)}
    >
      {toText(children)}
    </NitroText>
  );
}
