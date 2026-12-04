import { View } from 'nitro-ui-renderer';
import { hairlineWidth } from '../../helpers/external/utils';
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
  // A thin separator is one physical pixel. heroui's `hairlineWidth()` resolves to 1pt on NitroUI,
  // and layout rounds frames to whole points, so the 1pt line is scaled down to a pixel instead.
  const hairline = thickness === undefined && variant === 'thin' ? hairlineWidth() : 1;
  const hairlineStyle =
    hairline === 1 ? undefined : orientation === 'horizontal' ? { scaleY: hairline } : { scaleX: hairline };
  return (
    <View
      className={separatorClassNames.root({ variant, orientation, className })}
      layout={thicknessLayout === undefined ? layout : { ...thicknessLayout, ...layout }}
      {...rest}
      style={hairlineStyle === undefined ? rest.style : { ...hairlineStyle, ...rest.style }}
    />
  );
}

SeparatorRoot.displayName = DISPLAY_NAME.SEPARATOR_ROOT;

const Separator = SeparatorRoot;

export default Separator;
