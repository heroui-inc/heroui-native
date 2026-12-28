import { useMemo, type ReactNode } from 'react';
import type { PopupTriggerProps } from '../../../primitives/popup';
import * as PopupPrimitives from '../../../primitives/popup';
import { useAnimationSettings } from '../contexts/animation-settings-context';
import { createMotionComponent } from '../motion/create-motion-component';
import type {
  MotionAnimation,
  MotionDefaults,
  MotionLayer,
  MotionPressableStyle,
} from '../motion/motion.types';
import { useMotionTransition } from '../motion/use-motion-transition';
import {
  resolvePressableStyle,
  usePressState,
} from '../motion/use-press-state';
import { toDataAttributes } from '../utils/data-attributes';

/**
 * The trigger's open look (a scale, a highlight) runs as a CSS transition:
 * a light spring, so it moves with the content that grows out of it.
 */
export const POPUP_TRIGGER_MOTION: MotionDefaults<'transform'> = {
  transform: { duration: 300, bounce: 0.1 },
};

export type PopupTriggerAnimation = MotionAnimation;

export interface PopupStyledTriggerProps
  extends Omit<PopupTriggerProps, 'style'> {
  children?: ReactNode;
  className?: string;
  style?: MotionPressableStyle;
  /**
   * Motion of the trigger's own state changes (its open look).
   * - `undefined`: default motion
   * - `false`: the look changes at once
   * - object: `{ duration, easing }` or `{ duration, bounce }`
   *
   * With `render`, the rendered element animates itself: this prop is not
   * used.
   */
  animation?: PopupTriggerAnimation;
}

const MotionTrigger = createMotionComponent(PopupPrimitives.Trigger);

/**
 * The trigger of a styled popup. It carries `data-open` and
 * `data-disabled`, so its open look is a class.
 *
 * - Without `render` it is a Motion part: a change of class between states
 *   runs as a CSS transition.
 * - With `render`, the classes and data attributes go to the rendered
 *   element, which resolves and animates them itself (a `Button` does). So
 *   the element's own transform (its press scale) is never overridden.
 */
export function PopupTrigger({
  className,
  style,
  animation,
  onPressIn,
  onPressOut,
  ...props
}: PopupStyledTriggerProps) {
  const store = PopupPrimitives.usePopupStore();
  const isOpen = PopupPrimitives.usePopupIsOpen(store);
  const isRootDisabled = PopupPrimitives.usePopupIsDisabled(store);
  const isDisabled = Boolean(props.isDisabled || isRootDisabled);

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;

  const { isPressed, handlePressIn, handlePressOut } = usePressState({
    onPressIn,
    onPressOut,
  });

  const transition = useMotionTransition({
    animation,
    defaults: POPUP_TRIGGER_MOTION,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({ transition }),
    [transition]
  );

  if (props.render) {
    return (
      <PopupPrimitives.Trigger
        className={className}
        style={style as never}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        {...props}
        {...toDataAttributes({ open: isOpen, disabled: isDisabled })}
      />
    );
  }

  return (
    <MotionTrigger
      className={className}
      style={resolvePressableStyle(style, isPressed)}
      motionLayer={motionLayer}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      {...props}
      {...toDataAttributes({
        open: isOpen,
        pressed: isPressed,
        disabled: isDisabled,
      })}
    />
  );
}
