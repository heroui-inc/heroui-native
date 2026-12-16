import { forwardRef, memo } from 'react';
import Animated from 'react-native-reanimated';
import { HeroText } from '../../helpers/internal/components';
import { useFormField } from '../../helpers/internal/contexts';
import {
  useMotionPresence,
  useMotionRootDisabled,
} from '../../helpers/internal/motion';
import type { TextRef } from '../../helpers/internal/types';
import { toDataAttributes } from '../../helpers/internal/utils';
import {
  DISPLAY_NAME,
  NO_PRESENCE,
  ROOT_PRESENCE,
} from './description.constants';
import { descriptionClassNames } from './description.styles';
import type { DescriptionProps } from './description.types';

const AnimatedText = Animated.createAnimatedComponent(HeroText);

// --------------------------------------------------

const DescriptionRoot = forwardRef<TextRef, DescriptionProps>((props, ref) => {
  const {
    children,
    className,
    nativeID,
    isInvalid: localIsInvalid,
    isDisabled: localIsDisabled,
    hideOnInvalid = false,
    animation,
    ...restProps
  } = props;

  const isInvalid = useFormField('isInvalid', localIsInvalid);
  const isDisabled = useFormField('isDisabled', localIsDisabled);
  const isInsideField = useFormField('hasFieldPadding');

  const rootClassName = descriptionClassNames.root({
    isInsideField,
    className,
  });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  // Only `hideOnInvalid` makes the description come and go on its own
  const { entering, exiting } = useMotionPresence({
    animation: animation === 'disable-all' ? false : animation,
    defaults: hideOnInvalid ? ROOT_PRESENCE : NO_PRESENCE,
    isAllAnimationsDisabled,
  });

  if (isInvalid && hideOnInvalid) return null;

  return (
    <AnimatedText
      ref={ref}
      entering={entering}
      exiting={exiting}
      className={rootClassName}
      nativeID={nativeID}
      {...restProps}
      {...toDataAttributes({ invalid: isInvalid, disabled: isDisabled })}
    >
      {children}
    </AnimatedText>
  );
});

// --------------------------------------------------

/**
 * Description component for form fields and other UI elements.
 *
 * Provides accessible description text with proper styling. Can be linked to
 * form fields via the nativeID prop for accessibility support. Carries
 * `data-invalid` and `data-disabled`, so each state's look is a class.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/description
 */
const Description: typeof DescriptionRoot = memo(DescriptionRoot);
Description.displayName = DISPLAY_NAME.DESCRIPTION;

export default Description;
