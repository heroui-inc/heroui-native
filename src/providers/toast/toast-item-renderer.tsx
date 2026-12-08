import { memo, useMemo, useRef, useState } from 'react';
import { ToastItemContext } from './toast-item.context';
import type { ToastItemRendererProps } from './types';

/**
 * Renders one toast of the stack.
 *
 * The stack position is animated on the UI thread from the shared `stack`
 * value, so a toast does not need to re-render when the toasts around it are
 * shown or dismissed. It re-renders only when:
 * - its item changes,
 * - it moves behind / back into the visible stack (`isBehindStack`), or
 *   behind / in front of the front toast (`isStacked`, for screen readers),
 *   which re-renders `Toast` alone: the content element is memoized,
 * - its `index` changes, for custom `component` toasts only, which receive
 *   the live `index` as part of `ToastComponentProps`.
 */
export const ToastItemRenderer = memo(
  ({
    toastItem,
    show,
    hide,
    index,
    total,
    heights,
    stack,
    getStack,
    frontDrag,
    timers,
    wiggle,
    expansion,
    dismiss,
    maxVisibleToasts,
    isBehindStack = false,
    isStacked = false,
  }: ToastItemRendererProps) => {
    if (typeof toastItem.component !== 'function') {
      throw new Error(
        'Toast component must be a function that receives ToastComponentProps'
      );
    }

    /**
     * Goes up every time the item changes: the toast was updated (or a
     * promise toast settled)
     */
    const versionRef = useRef({ item: toastItem, version: 0 });
    if (versionRef.current.item !== toastItem) {
      versionRef.current = {
        item: toastItem,
        version: versionRef.current.version + 1,
      };
    }
    const updateVersion = versionRef.current.version;

    const itemContextValue = useMemo(
      () => ({
        isBehindStack,
        isStacked,
        updateVersion,
        stack,
        getStack,
        frontDrag,
        timers,
        wiggle,
        expansion,
        dismiss,
      }),
      [
        isBehindStack,
        isStacked,
        updateVersion,
        stack,
        getStack,
        frontDrag,
        timers,
        wiggle,
        expansion,
        dismiss,
      ]
    );

    /**
     * Library-built toasts do not read `index`; they keep the index they
     * mounted with so position changes do not rebuild their content.
     */
    const [mountIndex] = useState(index);
    const contentIndex = toastItem.isIndexIndependent ? mountIndex : index;

    const content = useMemo(
      () =>
        toastItem.component({
          id: toastItem.id,
          index: contentIndex,
          total,
          heights,
          maxVisibleToasts,
          show,
          hide,
        }),
      [toastItem, contentIndex, total, heights, maxVisibleToasts, show, hide]
    );

    return (
      <ToastItemContext.Provider value={itemContextValue}>
        {content}
      </ToastItemContext.Provider>
    );
  },
  (prevProps, nextProps) =>
    // show, hide, dismiss, total, heights, stack, getStack, frontDrag, timers
    // and wiggle are stable references for the lifetime of the provider
    prevProps.toastItem === nextProps.toastItem &&
    prevProps.isBehindStack === nextProps.isBehindStack &&
    prevProps.isStacked === nextProps.isStacked &&
    prevProps.expansion === nextProps.expansion &&
    prevProps.maxVisibleToasts === nextProps.maxVisibleToasts &&
    (nextProps.toastItem.isIndexIndependent === true ||
      prevProps.index === nextProps.index)
);
