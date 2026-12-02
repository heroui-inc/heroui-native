import { View } from 'nitro-ui-renderer';
import { DISPLAY_NAME } from './separator.constants';
import { separatorClassNames } from './separator.styles';
import type { SeparatorRootProps } from './separator.types';

function SeparatorRoot({
  variant = 'thin',
  orientation = 'horizontal',
  thickness,
  className,
  layout,
  ...rest
}: SeparatorRootProps) {
  const thicknessLayout =
    thickness === undefined ? undefined : orientation === 'horizontal' ? { height: thickness } : { width: thickness };
  return (
    <View
      className={separatorClassNames.root({ variant, orientation, className })}
      layout={thicknessLayout === undefined ? layout : { ...thicknessLayout, ...layout }}
      {...rest}
    />
  );
}

SeparatorRoot.displayName = DISPLAY_NAME.SEPARATOR_ROOT;

const Separator = SeparatorRoot;

export default Separator;
