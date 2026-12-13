import { StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/**
 * Root (track). Every state's look lives in `switch.css` as a data-attribute
 * rule (`data-selected`, `data-pressed`, `data-disabled`); override any of
 * them with utilities, e.g. `data-[selected=true]:bg-success`.
 */
const root = tv({
  base: 'switch__root',
});

/**
 * Thumb. Same data attributes as the root. Its distance from the edges is
 * `start-*`; its travel is a `translateX` the component computes, placed
 * before any transform class (`data-[pressed=true]:scale-110`).
 */
const thumb = tv({
  base: 'switch__thumb',
});

/**
 * Switch background style definition — generic absolute-fill container
 * behind the switch content (clipped by the root's `overflow: hidden`),
 * hosting theme-specific layers (e.g. a glass blur layer).
 */
const background = tv({
  base: 'switch__background',
});

const startContent = tv({
  base: 'switch__start-content',
});

const endContent = tv({
  base: 'switch__end-content',
});

export const switchClassNames = combineStyles({
  root,
  background,
  thumb,
  startContent,
  endContent,
});

export const switchStyleSheet = StyleSheet.create({
  borderCurve: {
    borderCurve: 'continuous',
  },
});
