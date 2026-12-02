import type { TextProps } from '../../helpers/internal/types';
import { Button } from '../button';
import { DISPLAY_NAME } from './link-button.constants';
import { linkButtonClassNames } from './link-button.styles';
import type { LinkButtonProps } from './link-button.types';

function LinkButtonRoot({ className, ...rest }: LinkButtonProps) {
  // heroui-native turns the press highlight off; NitroUI's Button has only the press scale.
  return <Button variant="ghost" className={linkButtonClassNames.root({ className })} {...rest} />;
}

function LinkButtonLabel(props: TextProps) {
  return <Button.Label {...props} />;
}

LinkButtonRoot.displayName = DISPLAY_NAME.LINK_BUTTON_ROOT;
LinkButtonLabel.displayName = DISPLAY_NAME.LINK_BUTTON_LABEL;

const LinkButton = Object.assign(LinkButtonRoot, {
  /** Link button label - renders text or custom content */
  Label: LinkButtonLabel,
});

export default LinkButton;
