import { createContext, useContext } from 'react';
import { HeroText } from '../../helpers/internal/components';
import type { TextProps } from '../../helpers/internal/types';
import { Render } from '../../primitives/render';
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
  render,
  className,
  style,
  children,
  ...rest
}: ButtonRootProps) {
  return (
    <ButtonContext.Provider value={{ variant, size, isDisabled }}>
      <Render.Pressable
        render={render}
        renderState={{ isDisabled }}
        className={buttonClassNames.root({ variant, size, isIconOnly, isDisabled, className })}
        style={{ cornerCurve: 'continuous', ...style }}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        isDisabled={isDisabled}
        pressScale={pressScale}
        {...rest}
      >
        {typeof children === 'string' || typeof children === 'number' ? (
          <ButtonLabel>{String(children)}</ButtonLabel>
        ) : (
          children
        )}
      </Render.Pressable>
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
