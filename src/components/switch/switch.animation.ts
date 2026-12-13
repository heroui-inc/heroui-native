import { useCallback, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent, ViewStyle } from 'react-native';
import type {
  MotionLayer,
  MotionResolved,
  MotionShared,
} from '../../helpers/internal/motion';
import { switchStyleSheet } from './switch.styles';

function toNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

const HIDDEN: ViewStyle = { opacity: 0 };

/** What the root shares with the thumb */
interface SwitchRootShared extends MotionShared {
  /** Root width for the current state; measured when it is not a number */
  width: number | undefined;
  borderWidth: number;
}

// --------------------------------------------------

/**
 * The root's library layer. It shares its width and border width for the
 * current state with the thumb, so a class like `data-[pressed=true]:w-14`
 * moves the thumb's end position with it.
 *
 * The width is measured only when it is not a plain number (e.g. `w-1/3`),
 * which costs one extra render on mount.
 */
export function useSwitchRootLayer(options: {
  transition: ViewStyle;
  onLayout: ((event: LayoutChangeEvent) => void) | undefined;
}) {
  const { transition, onLayout } = options;

  const [measuredWidth, setMeasuredWidth] = useState<number>();
  // Written while the bridge resolves the current style
  const needsMeasurement = useRef(false);

  const motionLayer = useMemo<MotionLayer>(
    () => ({
      base: switchStyleSheet.borderCurve,
      transition,
      share: (current): SwitchRootShared => {
        const width = toNumber(current.width);
        needsMeasurement.current = width === undefined;
        return {
          width: width ?? measuredWidth,
          borderWidth: toNumber(current.borderWidth) ?? 0,
        };
      },
    }),
    [transition, measuredWidth]
  );

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      if (needsMeasurement.current) {
        setMeasuredWidth(event.nativeEvent.layout.width);
      }
      onLayout?.(event);
    },
    [onLayout]
  );

  return { motionLayer, handleLayout };
}

// --------------------------------------------------

/**
 * The thumb's library layer: its travel, a `translateX` from the leading
 * edge, placed before any transform from className.
 *
 * Travel = inner root width − thumb width − leading and trailing offsets,
 * all read from the style resolved for the current state. A thumb or track
 * that changes size by state (`data-[pressed=true]:w-9`) therefore keeps the
 * thumb against the edge; give the size the same timing as the travel
 * (`animation={{ duration: 250, bounce: 0, width: true }}`) and the edge
 * stays pinned while both move.
 *
 * Sizes that are not plain numbers are measured. Until the travel is known
 * a selected thumb is hidden rather than flashing at the start, and the
 * bridge keeps transitions off, so the first placement does not animate.
 */
export function useSwitchThumbLayer(options: {
  transition: ViewStyle;
  isSelected: boolean;
  isRTL: boolean;
  onLayout: ((event: LayoutChangeEvent) => void) | undefined;
}) {
  const { transition, isSelected, isRTL, onLayout } = options;

  const [measured, setMeasured] = useState<{ width: number; start: number }>();
  // Written while the bridge resolves the current style
  const needsMeasurement = useRef(false);
  const root = useRef<{ width: number | undefined; borderWidth: number }>({
    width: undefined,
    borderWidth: 0,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({
      base: switchStyleSheet.borderCurve,
      transition,
      resolve: (current, shared): MotionResolved => {
        const rootWidth = toNumber(shared.width);
        const rootBorderWidth = toNumber(shared.borderWidth) ?? 0;
        root.current = { width: rootWidth, borderWidth: rootBorderWidth };

        const resolvedWidth = toNumber(current.width);
        const resolvedStart =
          toNumber(current.start) ?? toNumber(current.insetInlineStart);
        needsMeasurement.current =
          resolvedWidth === undefined || resolvedStart === undefined;

        const width = resolvedWidth ?? measured?.width;
        const start = resolvedStart ?? measured?.start;

        const travel =
          rootWidth !== undefined && width !== undefined && start !== undefined
            ? Math.max(0, rootWidth - 2 * rootBorderWidth - width - 2 * start)
            : undefined;

        const offset = isSelected && travel !== undefined ? travel : 0;

        return {
          transform: [{ translateX: isRTL ? -offset : offset }],
          style: isSelected && travel === undefined ? HIDDEN : undefined,
          isReady: travel !== undefined,
        };
      },
    }),
    [transition, isSelected, isRTL, measured]
  );

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      if (needsMeasurement.current) {
        const { x, width } = event.nativeEvent.layout;
        const { width: rootWidth, borderWidth } = root.current;
        const innerRootWidth =
          rootWidth !== undefined ? rootWidth - 2 * borderWidth : undefined;
        // Yoga reports x from the parent's left edge, borders included
        const start =
          isRTL && innerRootWidth !== undefined
            ? innerRootWidth - (x - borderWidth) - width
            : x - borderWidth;
        setMeasured((previous) =>
          previous?.width === width && previous.start === start
            ? previous
            : { width, start }
        );
      }
      onLayout?.(event);
    },
    [isRTL, onLayout]
  );

  return { motionLayer, handleLayout };
}
