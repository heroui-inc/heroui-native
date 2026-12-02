import { HeroText } from '../../helpers/internal/components';
import { DISPLAY_NAME } from './text.constants';
import { textClassNames } from './text.styles';
import type { TextProps } from './text.types';

function TextRoot({ type, align, color, weight, className, ...rest }: TextProps) {
  return <HeroText className={textClassNames.root({ type, align, color, weight, className })} {...rest} />;
}

TextRoot.displayName = DISPLAY_NAME.TEXT_ROOT;

const Text = TextRoot;

export default Text;
