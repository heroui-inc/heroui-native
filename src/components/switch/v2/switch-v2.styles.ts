import { tv } from '../../../helpers/external/utils/cn';

/**
 * All state visuals live in `src/styles/components/switch-v2.css` as
 * `data-*` selectors. Nothing here is reserved for animation.
 */
const root = tv({
  base: 'switch-v2__root',
});

const thumb = tv({
  base: 'switch-v2__thumb',
});

export const switchV2ClassNames = {
  root,
  thumb,
};
