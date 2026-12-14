import { forwardRef } from 'react';
import { Pressable, View, type GestureResponderEvent } from 'react-native';
import * as Render from '../render';
import type { RootProps, RootRef, ThumbProps, ThumbRef } from './switch.types';

// --------------------------------------------------

const Root = forwardRef<RootRef, RootProps>(
  (
    {
      isSelected,
      onSelectedChange,
      isDisabled,
      'onPress': onPressProp,
      'aria-valuetext': ariaValueText,
      ...props
    },
    ref
  ) => {
    function onPress(ev: GestureResponderEvent) {
      if (isDisabled) return;
      const newValue = !isSelected;
      onSelectedChange?.(newValue);
      onPressProp?.(ev);
    }

    const Component = props.render ? Render.Pressable : Pressable;

    return (
      <Component
        ref={ref}
        aria-disabled={isDisabled}
        role="switch"
        aria-checked={isSelected}
        aria-valuetext={ariaValueText ?? (isSelected ? 'on' : 'off')}
        onPress={onPress}
        accessibilityState={{
          checked: isSelected,
          disabled: isDisabled,
        }}
        disabled={isDisabled}
        {...props}
      />
    );
  }
);

Root.displayName = 'HeroUINative.Primitive.Switch.Root';

// --------------------------------------------------

const Thumb = forwardRef<ThumbRef, ThumbProps>((props, ref) => {
  const Component = props.render ? Render.View : View;

  return <Component ref={ref} role="presentation" {...props} />;
});

Thumb.displayName = 'HeroUINative.Primitive.Switch.Thumb';

export { Root, Thumb };
