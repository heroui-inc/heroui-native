import { forwardRef } from 'react';
import { View } from 'react-native';
import * as Render from '../render';
import type {
  IndicatorProps,
  IndicatorRef,
  RootProps,
  RootRef,
} from './activity-indicator.types';

// --------------------------------------------------

const Root = forwardRef<RootRef, RootProps>(
  ({ isLoading = true, ...props }, ref) => {
    const Component = props.render ? Render.View : View;

    return (
      <Component
        ref={ref}
        accessible
        accessibilityRole="progressbar"
        accessibilityState={{ busy: isLoading }}
        {...props}
      />
    );
  }
);

Root.displayName = 'HeroUINative.Primitive.ActivityIndicator.Root';

// --------------------------------------------------

const Indicator = forwardRef<IndicatorRef, IndicatorProps>((props, ref) => {
  const Component = props.render ? Render.View : View;

  return (
    <Component
      ref={ref}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      {...props}
    />
  );
});

Indicator.displayName = 'HeroUINative.Primitive.ActivityIndicator.Indicator';

export { Indicator, Root };
