import { memo, useMemo, useState } from 'react';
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
    setPlacement,
    maxVisibleToasts,
    isBehindStack = false,
    isStacked = false,
  }: ToastItemRendererProps) => {
    if (typeof toastItem.component !== 'function') {
      throw new Error(
        'Toast component must be a function that receives ToastComponentProps'
      );
    }

    // Goes up with every update of the toast (and when a promise toast
    // settles); counted by the store
    const updateVersion = toastItem.version;

    /**
     * Library-built toasts do not read `index`; they keep the index they
     * mounted with so position changes do not rebuild their content.
     */
    const [mountIndex] = useState(index);
    const contentIndex = toastItem.isIndexIndependent ? mountIndex : index;

    const toastId = toastItem.id;

    const componentProps = useMemo(
      () => ({
        id: toastId,
        index: contentIndex,
        total,
        heights,
        maxVisibleToasts,
        show,
        // Inside a toast, `hide()` without an ID means this toast. The
        // provider's `hide()` hides the front one, which in an expanded
        // stack is not necessarily the toast whose button was pressed.
        hide: (ids?: string | string[] | 'all') =>
          hide(ids === undefined ? toastId : ids),
      }),
      [toastId, contentIndex, total, heights, maxVisibleToasts, show, hide]
    );

    const content = useMemo(
      () => toastItem.component(componentProps),
      [toastItem, componentProps]
    );

    const itemContextValue = useMemo(
      () => ({
        componentProps,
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
        setPlacement,
      }),
      [
        componentProps,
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
        setPlacement,
      ]
    );

    return (
      <ToastItemContext.Provider value={itemContextValue}>
        {content}
      </ToastItemContext.Provider>
    );
  },
  (prevProps, nextProps) =>
    // show, hide, dismiss, setPlacement, total, heights, stack, getStack,
    // frontDrag, timers and wiggle are stable references for the lifetime of
    // the provider
    prevProps.toastItem === nextProps.toastItem &&
    prevProps.isBehindStack === nextProps.isBehindStack &&
    prevProps.isStacked === nextProps.isStacked &&
    prevProps.expansion === nextProps.expansion &&
    prevProps.maxVisibleToasts === nextProps.maxVisibleToasts &&
    (nextProps.toastItem.isIndexIndependent === true ||
      prevProps.index === nextProps.index)
);
