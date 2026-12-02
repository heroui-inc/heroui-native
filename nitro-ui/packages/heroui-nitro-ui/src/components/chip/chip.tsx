import { createContext, useContext, type ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { tv } from '../../helpers/cn';
import type { TextProps, ViewProps } from '../../helpers/types';
import { usePress } from '../../primitives/use-press';
import { HeroText } from '../../helpers/hero-text';

export type ChipSize = 'sm' | 'md' | 'lg';
export type ChipVariant = 'primary' | 'secondary' | 'tertiary' | 'soft';
export type ChipColor = 'accent' | 'default' | 'success' | 'warning' | 'danger';

export interface ChipProps extends Omit<ViewProps, 'children' | 'gestureRecognizers'> {
  variant?: ChipVariant;
  size?: ChipSize;
  color?: ChipColor;
  onPress?: () => void;
  /** Strings are wrapped in `Chip.Label`. */
  children?: ReactNode;
}

const variants: ChipVariant[] = ['primary', 'secondary', 'tertiary', 'soft'];
const colors: ChipColor[] = ['accent', 'default', 'success', 'warning', 'danger'];
const noColorClasses = { accent: '', default: '', success: '', warning: '', danger: '' };

// Mirrors src/components/chip/chip.styles.ts (compound variants generated from the same BEM names).
export const chipClassNames = {
  root: tv({
    base: 'chip__root',
    variants: {
      variant: {
        primary: '',
        secondary: 'chip__root--variant-secondary',
        tertiary: 'chip__root--variant-tertiary',
        soft: '',
      },
      size: { sm: 'chip__root--size-sm', md: 'chip__root--size-md', lg: 'chip__root--size-lg' },
      color: noColorClasses,
    },
    compoundVariants: (['primary', 'soft'] as const).flatMap((variant) =>
      colors.map((color) => ({ variant, color, className: `chip__root--variant-${variant}--color-${color}` })),
    ),
    defaultVariants: { size: 'md', variant: 'primary', color: 'accent' },
  }),
  label: tv({
    base: 'chip__label',
    variants: {
      variant: { primary: '', secondary: '', tertiary: '', soft: '' },
      size: { sm: 'chip__label--size-sm', md: 'chip__label--size-md', lg: 'chip__label--size-lg' },
      color: noColorClasses,
    },
    compoundVariants: variants.flatMap((variant) =>
      colors.map((color) => ({ variant, color, className: `chip__label--variant-${variant}--color-${color}` })),
    ),
    defaultVariants: { size: 'md', variant: 'primary', color: 'accent' },
  }),
};

const ChipContext = createContext<{ variant: ChipVariant; size: ChipSize; color: ChipColor }>({
  variant: 'primary',
  size: 'md',
  color: 'accent',
});

function ChipRoot({
  variant = 'primary',
  size = 'md',
  color = 'accent',
  onPress,
  className,
  style,
  children,
  ...rest
}: ChipProps) {
  const gestureRecognizers = usePress({ onPress, isDisabled: onPress === undefined, scale: 0.97 });
  return (
    <ChipContext.Provider value={{ variant, size, color }}>
      <View
        className={chipClassNames.root({ variant, size, color, className })}
        style={{ cornerCurve: 'continuous', ...style }}
        gestureRecognizers={gestureRecognizers}
        {...rest}
      >
        {typeof children === 'string' || typeof children === 'number' ? (
          <ChipLabel>{String(children)}</ChipLabel>
        ) : (
          children
        )}
      </View>
    </ChipContext.Provider>
  );
}

function ChipLabel({ className, ...rest }: TextProps) {
  const { variant, size, color } = useContext(ChipContext);
  return <HeroText className={chipClassNames.label({ variant, size, color, className })} {...rest} />;
}

export const useChip = () => useContext(ChipContext);

export const Chip = Object.assign(ChipRoot, { Label: ChipLabel });
