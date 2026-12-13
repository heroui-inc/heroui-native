import { forwardRef } from 'react';
import type { PressableRef, TextRef } from '../../helpers/internal/types';
import { Button } from '../button';
import type { ButtonLabelProps } from '../button/button.types';
import { DISPLAY_NAME } from './link-button.constants';
import linkButtonClassNames from './link-button.styles';
import type { LinkButtonProps } from './link-button.types';

// --------------------------------------------------

const LinkButtonRoot = forwardRef<PressableRef, LinkButtonProps>(
  (props, ref) => {
    const { className, ...restProps } = props;

    const rootClassName = linkButtonClassNames.root({ className });

    return (
      <Button
        ref={ref}
        variant="ghost"
        feedbackVariant="scale"
        className={rootClassName}
        {...restProps}
      />
    );
  }
);

// --------------------------------------------------

const LinkButtonLabel = forwardRef<TextRef, ButtonLabelProps>((props, ref) => {
  return <Button.Label ref={ref} {...props} />;
});

// --------------------------------------------------

LinkButtonRoot.displayName = DISPLAY_NAME.LINK_BUTTON_ROOT;
LinkButtonLabel.displayName = DISPLAY_NAME.LINK_BUTTON_LABEL;

/**
 * Compound LinkButton component
 *
 * @component LinkButton - A ghost-variant button with the press scale and no
 * highlight, designed for inline link-style interactions (e.g. "Terms" /
 * "Privacy Policy" links). The ghost variant and the feedback are fixed.
 *
 * @component LinkButton.Label - Text content of the link button. Inherits size and variant
 * styling from the parent LinkButton context (delegates to Button.Label).
 *
 * @see Full documentation: https://heroui.com/docs/native/components/link-button
 */
const LinkButton = Object.assign(LinkButtonRoot, {
  /** Link button label - renders text or custom content */
  Label: LinkButtonLabel,
});

export default LinkButton;
