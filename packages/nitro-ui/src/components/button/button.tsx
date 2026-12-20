import { createContext, useContext } from 'react';
import { View } from 'nitro-ui-renderer';
import { HeroText } from '../../helpers/internal/components';
import type { TextProps } from '../../helpers/internal/types';
import { usePress } from '../../primitives/use-press';
import { DISPLAY_NAME } from './button.constants';
import { buttonClassNames } from './button.styles';
import type { ButtonContextValue, ButtonRootProps } from './button.types';

const ButtonContext = createContext<ButtonContextValue>({
  variant: 'primary',
  size: 'md',
  isDisabled: false,
});

// --------------------------------------------------

function ButtonRoot({
  variant = 'primary',
  size = 'md',
  isIconOnly = false,
  isDisabled = false,
  onPress,
  onPressIn,
  onPressOut,
  pressScale,
  className,
  style,
  children,
  ...rest
}: ButtonRootProps) {
  const gestureRecognizers = usePress({ onPress, onPressIn, onPressOut, isDisabled, scale: pressScale });
  return (
    <ButtonContext.Provider value={{ variant, size, isDisabled }}>
      <View
        className={buttonClassNames.root({ variant, size, isIconOnly, isDisabled, className })}
        style={{ cornerCurve: 'continuous', ...style }}
        gestureRecognizers={gestureRecognizers}
        {...rest}
      >
        {typeof children === 'string' || typeof children === 'number' ? (
          <ButtonLabel>{String(children)}</ButtonLabel>
        ) : (
          children
        )}
      </View>
    </ButtonContext.Provider>
  );
}

// --------------------------------------------------

function ButtonLabel({ className, ...rest }: TextProps) {
  const { variant, size } = useContext(ButtonContext);
  return <HeroText className={buttonClassNames.label({ variant, size, className })} {...rest} />;
}

// --------------------------------------------------

ButtonRoot.displayName = DISPLAY_NAME.BUTTON_ROOT;
ButtonLabel.displayName = DISPLAY_NAME.BUTTON_LABEL;

export const useButton = () => useContext(ButtonContext);

const Button = Object.assign(ButtonRoot, {
  /** Button label - renders text with the variant and size styles */
  Label: ButtonLabel,
});

export default Button;
