import { CloseIcon } from '../../helpers/internal/components';
import { Button } from '../button';
import { DISPLAY_NAME } from './close-button.constants';
import { closeButtonClassNames } from './close-button.styles';
import type { CloseButtonProps } from './close-button.types';

function CloseButtonRoot({ iconProps, className, children, ...rest }: CloseButtonProps) {
  return (
    <Button variant="tertiary" size="sm" isIconOnly className={closeButtonClassNames.root({ className })} {...rest}>
      {children ?? <CloseIcon size={iconProps?.size ?? 18} color={iconProps?.color} />}
    </Button>
  );
}

CloseButtonRoot.displayName = DISPLAY_NAME.CLOSE_BUTTON_ROOT;

const CloseButton = CloseButtonRoot;

export default CloseButton;
