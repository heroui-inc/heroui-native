import type {
  Image as RNImage,
  ImageStyle as RNImageStyle,
  Pressable as RNPressable,
  PressableProps as RNPressableProps,
  Text as RNText,
  View as RNView,
  StyleProp,
} from 'react-native';
import type { ComponentPropsWithRender } from '../../helpers/internal/types';

type AnyProps = Record<string, any>;

/**
 * A host takes the props of the React Native component it stands for, and
 * the `render` that replaces that component's element
 */
type ViewHostProps = ComponentPropsWithRender<typeof RNView>;
type PressableHostProps = ComponentPropsWithRender<typeof RNPressable>;
type TextHostProps = ComponentPropsWithRender<typeof RNText>;
type ImageHostProps = ComponentPropsWithRender<typeof RNImage>;

type PressableStyle = RNPressableProps['style'];
type ImageStyle = StyleProp<RNImageStyle>;
type Style = PressableStyle | ImageStyle;

export type {
  AnyProps,
  ImageHostProps,
  ImageStyle,
  PressableHostProps,
  PressableStyle,
  Style,
  TextHostProps,
  ViewHostProps,
};
