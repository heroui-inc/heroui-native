import { useBindingValue } from '@heroui-native/react-store';
import { forwardRef, memo, useMemo } from 'react';
import Animated from 'react-native-reanimated';
import { HeroText } from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useFieldBinding,
  useFormField,
} from '../../helpers/internal/contexts';
import {
  useMotionPresence,
  useMotionRootDisabled,
} from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import { childrenToString } from '../../helpers/internal/utils';
import { DISPLAY_NAME, ROOT_PRESENCE } from './field-error.constants';
import { fieldErrorClassNames } from './field-error.styles';
import type { FieldErrorRootProps } from './field-error.types';

// --------------------------------------------------

function BoundMessage() {
  const field = useFieldBinding();
  return useBindingValue(field?.error);
}

const FieldErrorRoot = forwardRef<ViewRef, FieldErrorRootProps>(
  (props, ref) => {
    const {
      children,
      className,
      classNames,
      style,
      styles,
      textProps,
      isInvalid: localIsInvalid,
      animation,
      ...restProps
    } = props;

    const isInvalid = useFormField('isInvalid', localIsInvalid);
    const isInsideField = useFormField('hasFieldPadding');

    const { container, text } = fieldErrorClassNames.root({
      isInsideField,
    });

    const containerClassName = container({
      className: [className, classNames?.container],
    });

    const textClassName = text({
      className: [classNames?.text, textProps?.className],
    });

    const isAllAnimationsDisabled = useMotionRootDisabled(animation);

    const { entering, exiting } = useMotionPresence({
      animation: animation === 'disable-all' ? false : animation,
      defaults: ROOT_PRESENCE,
      isAllAnimationsDisabled,
    });

    const animationSettingsContextValue = useMemo(
      () => ({ isAllAnimationsDisabled }),
      [isAllAnimationsDisabled]
    );

    if (!isInvalid) return null;

    const stringifiedChildren =
      children === undefined ? <BoundMessage /> : childrenToString(children);
    const renderedChildren = stringifiedChildren ? (
      <HeroText
        {...textProps}
        className={textClassName}
        style={[styles?.text, textProps?.style]}
      >
        {stringifiedChildren}
      </HeroText>
    ) : (
      children
    );

    return (
      <AnimationSettingsProvider value={animationSettingsContextValue}>
        <Animated.View
          ref={ref}
          entering={entering}
          exiting={exiting}
          className={containerClassName}
          style={[style, styles?.container]}
          {...restProps}
        >
          {renderedChildren}
        </Animated.View>
      </AnimationSettingsProvider>
    );
  }
);

// --------------------------------------------------

/**
 * FieldError component for displaying validation errors
 *
 * @component FieldError - Error message container that fades in and out as it appears and goes.
 * Automatically wraps string children with Text component.
 * Hidden when isInvalid is false.
 */
const FieldError: typeof FieldErrorRoot = memo(FieldErrorRoot);
FieldError.displayName = DISPLAY_NAME.ROOT;

export default FieldError;
