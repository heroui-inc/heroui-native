import { forwardRef } from 'react';
import { withUniwind } from 'uniwind';
import { CloseIcon } from '../../helpers/internal/components';
import type { PressableRef } from '../../helpers/internal/types';
import { toDataAttributes } from '../../helpers/internal/utils';
import { Button } from '../button';
import { usePressableFeedback } from '../pressable-feedback';
import { DISPLAY_NAME } from './close-button.constants';
import closeButtonClassNames from './close-button.styles';
import type { CloseButtonProps } from './close-button.types';

/** The icon takes its color from a class (`colorClassName="accent-*"`) */
const StyledCloseIcon = withUniwind(CloseIcon);

/**
 * The default icon. It carries the button's states, so its `colorClassName`
 * can change on press: `data-[pressed=true]:accent-foreground`.
 */
function CloseButtonIcon({
  iconProps,
}: {
  iconProps: CloseButtonProps['iconProps'];
}) {
  const { isPressed, isDisabled } = usePressableFeedback();

  return (
    <StyledCloseIcon
      size={iconProps?.size}
      defaultSize={18}
      className={iconProps?.className}
      color={iconProps?.color}
      colorClassName={closeButtonClassNames.icon({
        className: iconProps?.colorClassName,
      })}
      {...toDataAttributes({ pressed: isPressed, disabled: isDisabled })}
    />
  );
}

// --------------------------------------------------

const CloseButtonRoot = forwardRef<PressableRef, CloseButtonProps>(
  (props, ref) => {
    const { iconProps, className, children, ...restProps } = props;

    /** Resolved root className from close-button styles */
    const rootClassName = closeButtonClassNames.root({ className });

    return (
      <Button
        ref={ref}
        variant="tertiary"
        size="sm"
        isIconOnly
        aria-label="Close"
        className={rootClassName}
        hitSlop={12}
        {...restProps}
      >
        {children ?? <CloseButtonIcon iconProps={iconProps} />}
      </Button>
    );
  }
);

// --------------------------------------------------

CloseButtonRoot.displayName = DISPLAY_NAME.CLOSE_BUTTON_ROOT;

/**
 * Compound CloseButton component
 *
 * @component CloseButton - A specialized button component that renders a close icon by default.
 * It is a Button with default variant='tertiary', size='sm', and isIconOnly=true.
 * Screen readers announce it as "Close"; pass `aria-label` to change that.
 * The close icon can be customized via the iconProps prop, or you can provide custom children.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/close-button
 */
const CloseButton = CloseButtonRoot;

export default CloseButton;
