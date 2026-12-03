import Input from '../input/input';
import { DISPLAY_NAME } from './text-area.constants';
import { textAreaClassNames } from './text-area.styles';
import type { TextAreaProps } from './text-area.types';

/**
 * TextArea - a multiline Input for longer text, like heroui-native's. Multiline is fixed when the
 * native input is created (NitroUI), and its text starts at the top, as with `textAlignVertical="top"`.
 */
function TextArea({ multiline = true, className, ...rest }: TextAreaProps) {
  return <Input className={textAreaClassNames.root({ className })} multiline={multiline} {...rest} />;
}

TextArea.displayName = DISPLAY_NAME.TEXT_AREA;

export default TextArea;
