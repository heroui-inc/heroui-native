import { createContext, useContext, type ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { tv } from '../../helpers/cn';
import type { TextProps, ViewProps } from '../../helpers/types';
import { usePress } from '../../primitives/use-press';
import { HeroText } from '../../helpers/hero-text';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'outline' | 'ghost' | 'danger' | 'danger-soft';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<ViewProps, 'children' | 'gestureRecognizers'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isIconOnly?: boolean;
  isDisabled?: boolean;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  /** Press scale; `false` disables it. */
  pressScale?: number | false;
  /** Strings are wrapped in `Button.Label`. */
  children?: ReactNode;
}

// Mirrors src/components/button/button.styles.ts
export const buttonClassNames = {
  root: tv({
    base: 'button__root',
    variants: {
      variant: {
        primary: 'button__root--variant-primary',
        secondary: 'button__root--variant-secondary',
        tertiary: 'button__root--variant-tertiary',
        outline: 'button__root--variant-outline',
        ghost: 'button__root--variant-ghost',
        danger: 'button__root--variant-danger',
        'danger-soft': 'button__root--variant-danger-soft',
      },
      size: {
        sm: 'button__root--size-sm',
        md: 'button__root--size-md',
        lg: 'button__root--size-lg',
      },
      isIconOnly: { true: 'button__root--is-icon-only' },
      // heroui-native uses `disabled:element-disabled`, driven by Pressable's `disabled` prop.
      isDisabled: { true: 'element-disabled' },
    },
    defaultVariants: { variant: 'primary', size: 'md', isIconOnly: false, isDisabled: false },
  }),
  label: tv({
    base: 'button__label',
    variants: {
      variant: {
        primary: 'button__label--variant-primary',
        secondary: 'button__label--variant-secondary',
        tertiary: 'button__label--variant-tertiary',
        outline: 'button__label--variant-outline',
        ghost: 'button__label--variant-ghost',
        danger: 'button__label--variant-danger',
        'danger-soft': 'button__label--variant-danger-soft',
      },
      size: {
        sm: 'button__label--size-sm',
        md: 'button__label--size-md',
        lg: 'button__label--size-lg',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  }),
};

const ButtonContext = createContext<{ variant: ButtonVariant; size: ButtonSize; isDisabled: boolean }>({
  variant: 'primary',
  size: 'md',
  isDisabled: false,
});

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
}: ButtonProps) {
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

function ButtonLabel({ className, ...rest }: TextProps) {
  const { variant, size } = useContext(ButtonContext);
  return <HeroText className={buttonClassNames.label({ variant, size, className })} {...rest} />;
}

export const useButton = () => useContext(ButtonContext);

export const Button = Object.assign(ButtonRoot, { Label: ButtonLabel });
