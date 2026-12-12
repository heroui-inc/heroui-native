import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

const root = tv({
  base: 'spinner__root',
  variants: {
    size: {
      sm: 'spinner__root--size-sm',
      md: 'spinner__root--size-md',
      lg: 'spinner__root--size-lg',
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

const indicator = tv({
  base: 'spinner__indicator',
});

export const spinnerClassNames = combineStyles({
  root,
  indicator,
});

export const spinnerStyleSheet = StyleSheet.create({
  /** The view that turns: fills the indicator, so it turns around its center */
  spin: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
