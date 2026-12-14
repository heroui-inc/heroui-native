import type { ButtonRootProps } from '../button/button.types';

/**
 * Props for customizing the close icon
 */
export interface CloseButtonIconProps {
  /**
   * Size of the icon
   * @default 18
   */
  size?: number;
  /**
   * Color of the icon; wins over `colorClassName`
   */
  color?: string;
  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * (`accent-danger`). The icon carries the button's states, so a state
   * class works too: `data-[pressed=true]:accent-foreground`.
   * @default 'accent-muted'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * Props for the CloseButton component
 *
 * Extends ButtonRootProps, allowing full override of all button props.
 * Defaults to variant='tertiary', size='sm', isIconOnly=true, and
 * aria-label="Close", which screen readers announce for the icon-only button.
 */
export type CloseButtonProps = ButtonRootProps & {
  /**
   * Props for customizing the close icon
   */
  iconProps?: CloseButtonIconProps;
};
