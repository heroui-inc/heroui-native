import { createContext, useContext } from 'react';
import { HeroText } from '../../helpers/internal/components';
import type { TextProps } from '../../helpers/internal/types';
import { Render } from '../../primitives';
import { DISPLAY_NAME } from './chip.constants';
import { chipClassNames } from './chip.styles';
import type { ChipContextValue, ChipRootProps } from './chip.types';

const ChipContext = createContext<ChipContextValue>({
  variant: 'primary',
  size: 'md',
  color: 'accent',
});

// --------------------------------------------------

function ChipRoot({
  variant = 'primary',
  size = 'md',
  color = 'accent',
  onPress,
  render,
  className,
  style,
  children,
  ...rest
}: ChipRootProps) {
  return (
    <ChipContext.Provider value={{ variant, size, color }}>
      <Render.Pressable
        render={render}
        className={chipClassNames.root({ variant, size, color, className })}
        style={{ cornerCurve: 'continuous', ...style }}
        onPress={onPress}
        isDisabled={onPress === undefined}
        pressScale={0.97}
        {...rest}
      >
        {typeof children === 'string' || typeof children === 'number' ? (
          <ChipLabel>{String(children)}</ChipLabel>
        ) : (
          children
        )}
      </Render.Pressable>
    </ChipContext.Provider>
  );
}

// --------------------------------------------------

function ChipLabel({ className, ...rest }: TextProps) {
  const { variant, size, color } = useContext(ChipContext);
  return <HeroText className={chipClassNames.label({ variant, size, color, className })} {...rest} />;
}

// --------------------------------------------------

ChipRoot.displayName = DISPLAY_NAME.CHIP_ROOT;
ChipLabel.displayName = DISPLAY_NAME.CHIP_LABEL;

export const useChip = () => useContext(ChipContext);

const Chip = Object.assign(ChipRoot, {
  /** Chip label - renders text with the variant, size and color styles */
  Label: ChipLabel,
});

export default Chip;
