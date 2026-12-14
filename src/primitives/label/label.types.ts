import type { ViewStyle } from 'react-native';
import type {
  PlainTextProps,
  PressableRef,
  RenderablePressableProps,
  TextRef,
} from '../../helpers/internal/types';

/**
 * Props for the label root component.
 *
 * @extends RenderablePressableProps Inherits pressable props except 'children', 'hitSlop', and 'style'
 */
type RootProps = Omit<
  RenderablePressableProps,
  'children' | 'hitSlop' | 'disabled' | 'style'
> & {
  /** The content to be rendered inside the label */
  children: React.ReactNode;
  /** Whether the label is disabled */
  isDisabled?: boolean;
  /** Style properties for the label container */
  style?: ViewStyle;
};

/**
 * Props for the label text component.
 *
 */
type TextProps = PlainTextProps & {
  /** Equivalent to `id` so that the same value can be passed as `aria-labelledby` to the input element */
  nativeID?: string;
};

/** Reference type for the label root component */
type RootRef = PressableRef;

export type { RootProps, RootRef, TextProps, TextRef };
