import type {
  BaseAnimationBuilder,
  EntryOrExitLayoutType,
  LayoutAnimationFunction,
} from 'react-native-reanimated';
import type { Motion, MotionProperties } from '../motion/motion.types';

/** A layout transition: a Reanimated preset, builder or worklet */
export type LayoutTransition =
  | BaseAnimationBuilder
  | LayoutAnimationFunction
  | typeof BaseAnimationBuilder
  | undefined;

/**
 * Motion of a popup overlay (Dialog, Popover, Select, Menu).
 * - popover presentation: it fades in as it mounts and out as it unmounts
 * - dialog and bottom-sheet presentations: its fade follows the content and
 *   the swipe, so no timing applies there
 * - `undefined`: default motion: fades in over 200 ms and out over 150 ms
 * - `false`: the overlay appears and disappears at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for both fades, and `entering` / `exiting`: a timing for one
 *   direction, or a preset that replaces it
 *
 * The overlay's strength is its color: `bg-black/40`.
 */
export type PopupOverlayAnimation =
  | false
  | (Motion & {
      entering?: EntryOrExitLayoutType | Motion;
      exiting?: EntryOrExitLayoutType | Motion;
    });

/**
 * Motion of popup content in the dialog presentation (Dialog, Select): it
 * grows from 0.96 and fades in as it mounts, and shrinks back and fades out
 * as it unmounts. Swiping it down to dismiss follows the finger, then
 * continues with the release speed.
 * - `undefined`: default motion: in over 200 ms (`ease-out`), out over
 *   150 ms (`ease-in`)
 * - `false`: the content appears and disappears at once, and can't be swiped
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for both, and `entering` / `exiting`: a timing for one
 *   direction, or a preset that replaces it
 *
 * @example
 * <Dialog.Content animation={{ entering: { duration: 350, bounce: 0.3 } }} />
 */
export type PopupDialogContentAnimation =
  | false
  | (Motion & {
      entering?: EntryOrExitLayoutType | Motion;
      exiting?: EntryOrExitLayoutType | Motion;
    });

/**
 * Motion of popup content in the popover presentation (Popover, Select,
 * Menu). The content carries `data-ready`: `false` while it is measured and
 * placed, `true` once it is on screen, so the entrance is a CSS transition
 * between the two looks (`data-[ready=false]:scale-90` changes it).
 * - `undefined`: default motion: once placed, the content fades in, grows
 *   from 0.97 and slides in from the trigger over 200 ms (`ease-out`); on
 *   close it fades and slides back over 150 ms (`ease-out`)
 * - `false`: the content appears and disappears at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the entrance and the exit, per-property timings for the
 *   entrance (`opacity`, `transform`), and `entering` / `exiting`: a timing
 *   for that direction only, or a preset that replaces the default
 *
 * @example
 * <Popover.Content animation={{ duration: 300, bounce: 0.2 }} />
 * <Popover.Content
 *   animation={{
 *     entering: { duration: 300, bounce: 0.5 },
 *     exiting: { duration: 150, easing: 'ease-in' },
 *   }}
 * />
 * <Popover.Content animation={{ entering: ZoomIn, exiting: ZoomOut }} />
 */
export type PopupPopoverContentAnimation =
  | false
  | (Motion &
      MotionProperties & {
        /**
         * A timing for the default entrance only, or a preset that replaces
         * it (played once the content is placed)
         */
        entering?: EntryOrExitLayoutType | Motion;
        /** A timing for the default exit only, or a preset that replaces it */
        exiting?: EntryOrExitLayoutType | Motion;
      });
