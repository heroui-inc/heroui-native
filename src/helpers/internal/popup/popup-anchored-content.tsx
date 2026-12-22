import { useLayoutEffect, useMemo, type ReactNode, type Ref } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import type {
  PopupContentProps,
  PopupPositionerOptions,
} from '../../../primitives/popup';
import * as PopupPrimitives from '../../../primitives/popup';
import { useAnimationSettings } from '../contexts/animation-settings-context';
import { createMotionComponent } from '../motion/create-motion-component';
import type {
  MotionDefaults,
  MotionLayer,
  MotionStyle,
} from '../motion/motion.types';
import {
  NO_TRANSITION,
  useMotionTransition,
} from '../motion/use-motion-transition';
import { useSignal } from '../store';
import type { ViewRef } from '../types';
import { toDataAttributes } from '../utils/data-attributes';
import {
  POPUP_CONTENT_ENTER,
  POPUP_CONTENT_EXIT,
  usePopupPresenceMotion,
  type PopupPresenceAnimation,
  type PopupPresenceChannel,
} from './popup.motion';

/**
 * How much further a card shrinks for each card opened above the one
 * directly on top of it, and where that stops
 */
const NESTED_DEPTH_SCALE = 0.96;
const MAX_NESTED_DEPTH = 3;

export interface PopupAnchoredContentProps
  extends PopupPositionerOptions,
    Omit<PopupContentProps, 'style' | 'ref'> {
  ref?: Ref<ViewRef>;
  className?: string;
  style?: MotionStyle;
  animation?: PopupPresenceAnimation;
  /** Static library styles of the content that className may override */
  base?: ViewStyle;
  /** The part's entrance timing, when it differs from the shared one */
  enterDefaults?: MotionDefaults<PopupPresenceChannel>;
  /** The part's exit timing, when it differs from the shared one */
  exitDefaults?: MotionDefaults<PopupPresenceChannel>;
  /**
   * Fades the content while a popup opened from it is on top (a menu card
   * behind a sub-menu card). The fade is a layer of the card's own color
   * over its content, so the card stays opaque.
   */
  dimWhenNested?: boolean;
  children?: ReactNode;
}

const MotionContent = createMotionComponent(PopupPrimitives.Content);

/** Every prop that only places anchored content */
const POSITIONER_PROPS: readonly (keyof PopupPositionerOptions)[] = [
  'placement',
  'align',
  'offset',
  'alignOffset',
  'avoidCollisions',
  'insets',
  'width',
  'overlap',
  'overlapX',
  'minMainSize',
  'disablePositioningStyle',
];

/**
 * Drops the props that only place anchored content (`placement`, `align`,
 * `width`…). A content part passes the rest to another presentation, where
 * a placement means nothing.
 */
export function omitPositionerProps<T extends PopupPositionerOptions>(
  props: T
): Omit<T, keyof PopupPositionerOptions> {
  const rest: Partial<T> = { ...props };
  for (const key of POSITIONER_PROPS) {
    delete rest[key];
  }
  return rest as Omit<T, keyof PopupPositionerOptions>;
}

const MotionDim = createMotionComponent(View);

const NESTED_DIM_CLASS_NAME = 'popup__nested-dim';

/** The fade of a card's rows as a card opens over it and leaves again */
const NESTED_DIM_MOTION: MotionDefaults<'opacity'> = {
  opacity: { duration: 200, easing: 'ease-out' },
};

/** A color that shows nothing: a card whose surface is a layer of its own */
function isTransparent(color: string) {
  return (
    color === 'transparent' ||
    /^#[0-9a-f]{6}00$/i.test(color) ||
    /,\s*0(\.0+)?\s*\)$/.test(color)
  );
}

/** What the card tells the layer that fades its rows: its color and corners */
const shareSurface: NonNullable<MotionLayer['share']> = (current) => ({
  surfaceColor:
    typeof current.backgroundColor === 'string'
      ? current.backgroundColor
      : undefined,
  surfaceRadius:
    typeof current.borderRadius === 'number' ? current.borderRadius : undefined,
});

/**
 * The layer that fades a card's rows is the card's own color over them. A
 * card restyled with classes keeps that: the layer follows the color and
 * the corners the card ended up with. A card with no color of its own (a
 * gradient or a blur behind it) keeps the layer's default color.
 */
const resolveDimSurface: NonNullable<MotionLayer['resolve']> = (
  _current,
  shared
) => {
  const { surfaceColor, surfaceRadius } = shared;
  const hasColor =
    typeof surfaceColor === 'string' && !isTransparent(surfaceColor);
  return {
    style: {
      ...(hasColor ? { backgroundColor: surfaceColor } : null),
      ...(typeof surfaceRadius === 'number'
        ? { borderRadius: surfaceRadius }
        : null),
    },
  };
};

const CONTENT_BASE: ViewStyle = {
  // The wrapper limits the height to the room on screen: the content
  // shrinks with it, so a scroll view inside can scroll
  flexShrink: 1,
};

/**
 * Content of a popup in the popover presentation: a wrapper that the
 * positioner places next to the trigger, and inside it the content card.
 *
 * The card carries `data-open` (`false` while it is measured and placed
 * and again while it closes), `data-side` and `data-align` (where it ended
 * up) and `data-nested-open` (a popup opened from it is on top). Its
 * entrance and exit are CSS transitions between the `data-open` looks, and
 * it grows from its trigger: the transform origin is the anchor.
 */
export function PopupAnchoredContent({
  ref,
  placement = 'bottom',
  align = 'start',
  offset,
  alignOffset,
  avoidCollisions,
  insets,
  width,
  overlap,
  overlapX,
  minMainSize,
  disablePositioningStyle,
  className,
  style,
  animation,
  base,
  enterDefaults = POPUP_CONTENT_ENTER,
  exitDefaults = POPUP_CONTENT_EXIT,
  dimWhenNested = false,
  children,
  ...props
}: PopupAnchoredContentProps) {
  const store = PopupPrimitives.usePopupStore();
  const phase = useSignal(store.phase);
  const nestedDepth = useSignal(store.nestedDepth);

  const positioner = PopupPrimitives.usePopupPositioner({
    placement,
    align,
    offset,
    alignOffset,
    avoidCollisions,
    insets,
    width,
    overlap,
    overlapX,
    minMainSize,
    disablePositioningStyle,
  });

  const isEntering = phase === 'opening' || phase === 'open';
  const isShown = phase === 'open';

  const { transition: presenceTransition, exitDuration } =
    usePopupPresenceMotion({
      animation,
      enterDefaults,
      exitDefaults,
      isEntering,
    });

  /**
   * Nothing transitions while the content is measured and placed: it is
   * hidden then, and what changes is where it ends up (`data-side` after a
   * flip, the transform origin), not a look to animate. A class that
   * follows the side would otherwise animate away from the side the
   * content never showed on. The entrance starts in the commit that shows
   * the content, with its transition.
   */
  const transition = phase === 'opening' ? NO_TRANSITION : presenceTransition;

  // The popup stays mounted for the longest exit of its parts
  useLayoutEffect(
    () => PopupPrimitives.registerPopupExit(store, exitDuration),
    [store, exitDuration]
  );

  const position = positioner.position;
  const originX = position?.originX;
  const originY = position?.originY;

  // Each card above the one on top of this one shrinks it a little more
  const extraDepth = Math.min(Math.max(nestedDepth - 1, 0), MAX_NESTED_DEPTH);
  const depthScale = Math.pow(NESTED_DEPTH_SCALE, extraDepth);

  const motionLayer = useMemo<MotionLayer>(
    () => ({
      base: base ? { ...CONTENT_BASE, ...base } : CONTENT_BASE,
      transition,
      resolve: () => ({
        style:
          originX === undefined || originY === undefined
            ? undefined
            : { transformOrigin: [originX, originY, 0] },
        // Before the className transform, which keeps its shape per state
        transform: [{ scale: depthScale }],
      }),
      // The layer that fades the card's rows takes the card's own color
      // and corners, whatever classes gave them
      share: dimWhenNested ? shareSurface : undefined,
    }),
    [base, transition, originX, originY, depthScale, dimWhenNested]
  );

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;
  const dimTransition = useMotionTransition({
    animation: animation === false ? false : undefined,
    defaults: NESTED_DIM_MOTION,
    isAllAnimationsDisabled,
  });
  const dimMotionLayer = useMemo<MotionLayer>(
    () => ({ transition: dimTransition, resolve: resolveDimSurface }),
    [dimTransition]
  );

  // A move while open (the keyboard, a rotation) glides; the first
  // placement does not
  const moveTransition = useMemo<ViewStyle>(
    () =>
      ({
        transitionProperty: 'transform',
        transitionDuration: positioner.moveDuration,
        transitionTimingFunction: 'ease-out',
      }) as ViewStyle,
    [positioner.moveDuration]
  );

  return (
    <Animated.View
      ref={positioner.ref}
      onLayout={positioner.onLayout}
      collapsable={false}
      pointerEvents="box-none"
      style={[
        positioner.style,
        isShown && exitDuration > 0 ? moveTransition : NO_TRANSITION,
      ]}
    >
      <MotionContent
        ref={ref}
        className={className}
        style={style}
        motionLayer={motionLayer}
        pointerEvents={isEntering && positioner.isPlaced ? 'auto' : 'none'}
        // Behind another card, screen readers skip this one
        accessibilityElementsHidden={nestedDepth > 0}
        importantForAccessibility={
          nestedDepth > 0 ? 'no-hide-descendants' : 'auto'
        }
        {...props}
        {...toDataAttributes({
          open: isShown,
          side: position?.side ?? placement,
          align,
          nestedOpen: nestedDepth > 0,
        })}
      >
        {children}
        {dimWhenNested ? (
          <MotionDim
            className={NESTED_DIM_CLASS_NAME}
            motionLayer={dimMotionLayer}
            pointerEvents="none"
            {...toDataAttributes({ nestedOpen: nestedDepth > 0 })}
          />
        ) : null}
      </MotionContent>
    </Animated.View>
  );
}
