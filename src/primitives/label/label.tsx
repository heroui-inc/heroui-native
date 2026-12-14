import { forwardRef } from 'react';
import { Pressable, Text as RNText } from 'react-native';
import * as Render from '../render';
import type { RootProps, RootRef, TextProps, TextRef } from './label.types';

const Root = forwardRef<RootRef, RootProps>((props, ref) => {
  const Component = props.render ? Render.Pressable : Pressable;

  return <Component ref={ref} {...props} />;
});

Root.displayName = 'HeroUINative.Primitive.Label.Root';

// --------------------------------------------------

const Text = forwardRef<TextRef, TextProps>((props, ref) => {
  const Component = props.render ? Render.Text : RNText;

  return <Component ref={ref} {...props} />;
});

Text.displayName = 'HeroUINative.Primitive.Label.Text';

export { Root, Text };
