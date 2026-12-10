import { isAnimationDisabled } from '../button/button.utils';
import type { LinkButtonProps } from './link-button.types';

/**
 * LinkButton's animation for the underlying Button: the highlight is always
 * off. The values that turn motion off (`false`, `'disabled'`,
 * `'disable-all'`) pass through unchanged, so the scale stops and
 * `'disable-all'` still reaches the children.
 */
export function resolveLinkButtonAnimation(
  animation: LinkButtonProps['animation']
): LinkButtonProps['animation'] {
  if (isAnimationDisabled(animation)) {
    return animation;
  }
  return {
    ...(typeof animation === 'object' && animation !== null ? animation : {}),
    highlight: false,
  };
}
