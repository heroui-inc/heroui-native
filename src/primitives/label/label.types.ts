import type { ViewStyle } from 'react-native';
import type {
  PressableRef,
  RenderablePressableProps,
  RenderableTextProps,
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
 * @extends RenderableTextProps Inherits text props with the `render` prop
 */
type TextProps = RenderableTextProps & {
  /** Equivalent to `id` so that the same value can be passed as `aria-labelledby` to the input element */
  nativeID?: string;
};

/** Reference type for the label root component */
type RootRef = PressableRef;

export type { RootProps, RootRef, TextProps, TextRef };
