import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { AccessibilityInfo, Platform, StyleSheet } from 'react-native';
import { useResolveClassNames } from 'uniwind';

interface UseContentLayoutStyleParams {
  rootClassName?: string;
  style?: StyleProp<ViewStyle>;
}

interface ContentLayoutStyle {
  /** Style of the content view that wraps the toast children */
  contentStyle: ViewStyle;
  /** Style that removes from the root what the content view took over */
  rootResetStyle: ViewStyle | undefined;
  /**
   * Whether the root lays out its children in a row, where the content
   * view gets its height from the cross axis (`alignSelf`) instead of the
   * main axis (`flexGrow`)
   */
  isRowLayout: boolean;
}

/**
 * Flex container properties the content view copies from the toast root
 */
const CONTAINER_STYLE_KEYS = [
  'flexDirection',
  'flexWrap',
  'alignItems',
  'alignContent',
  'justifyContent',
  'gap',
  'rowGap',
  'columnGap',
] as const satisfies readonly (keyof ViewStyle)[];

/**
 * Padding properties the content view takes over from the toast root
 */
const PADDING_STYLE_KEYS = [
  'padding',
  'paddingHorizontal',
  'paddingVertical',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'paddingStart',
  'paddingEnd',
  'paddingBlock',
  'paddingBlockStart',
  'paddingBlockEnd',
  'paddingInline',
  'paddingInlineStart',
  'paddingInlineEnd',
] as const satisfies readonly (keyof ViewStyle)[];

/**
 * Layout of the content view that wraps the toast children.
 *
 * The children are wrapped so they can fade without the toast surface
 * (background color, border, shadow, `Toast.Background`) fading with them.
 * The wrapper must not change the layout a consumer sets on the toast root
 * through `className` or `style`, so it:
 * - fills the root on both axes,
 * - takes over the root's padding, so absolutely positioned children still
 *   resolve against the root's edges,
 * - lays out the children with the root's flex container properties
 *   (`flex-row`, `gap-*`, `items-*`, `justify-*`).
 *
 * In a column root the wrapper never shrinks: a toast stacked behind a
 * shorter front toast keeps its content at its natural height and the root
 * clips it.
 */
export function useContentLayoutStyle({
  rootClassName,
  style,
}: UseContentLayoutStyleParams): ContentLayoutStyle {
  const resolvedRootClassName = useResolveClassNames(rootClassName ?? '');

  return useMemo(() => {
    const rootStyle: ViewStyle = {
      ...(resolvedRootClassName as ViewStyle | undefined),
      ...(style ? StyleSheet.flatten(style) : undefined),
    };

    const isRowLayout = rootStyle.flexDirection?.startsWith('row') ?? false;

    const contentStyle: Record<string, unknown> = {
      alignSelf: 'stretch',
      flexGrow: 1,
      // A row root sizes the wrapper on its main axis: let it shrink to the
      // available width so text wraps
      flexShrink: isRowLayout ? 1 : 0,
    };

    for (const key of CONTAINER_STYLE_KEYS) {
      if (rootStyle[key] !== undefined) contentStyle[key] = rootStyle[key];
    }

    let rootResetStyle: Record<string, unknown> | undefined;

    for (const key of PADDING_STYLE_KEYS) {
      if (rootStyle[key] !== undefined) {
        contentStyle[key] = rootStyle[key];
        rootResetStyle ??= {};
        rootResetStyle[key] = 0;
      }
    }

    return {
      contentStyle: contentStyle as ViewStyle,
      rootResetStyle: rootResetStyle as ViewStyle | undefined,
      isRowLayout,
    };
  }, [resolvedRootClassName, style]);
}

// --------------------------------------------------

/**
 * Part of a toast whose text is read out when the toast is announced
 */
export type ToastAnnouncementPart = 'title' | 'description';

interface UseToastAnnouncementParams {
  /**
   * Whether the toast is hidden from screen readers (stacked behind the
   * front toast). It is announced once it is not.
   */
  isHidden: boolean;
  /**
   * Whether the announcement interrupts what the screen reader is saying
   */
  isAssertive: boolean;
  /**
   * Text to announce in place of the title and description
   */
  label: string | undefined;
}

/**
 * Announces a toast to VoiceOver.
 *
 * Android announces a toast through its live region (`aria-live` on the
 * root); iOS has no live regions, so the text is posted as an announcement
 * there. The text is the `label`, or else the title and description, which
 * register their text through the returned function. A toast is announced
 * when it is shown and again whenever its text changes (for example when a
 * promise toast settles), but never twice with the same text.
 *
 * @returns Function the title and description call with their text
 */
export function useToastAnnouncement({
  isHidden,
  isAssertive,
  label,
}: UseToastAnnouncementParams) {
  const partsRef = useRef<Partial<Record<ToastAnnouncementPart, string>>>({});
  const lastAnnouncedRef = useRef<string | undefined>(undefined);
  const isScheduledRef = useRef(false);
  const isMountedRef = useRef(true);

  const optionsRef = useRef({ isHidden, isAssertive, label });
  optionsRef.current = { isHidden, isAssertive, label };

  /**
   * Announces once per round of changes: the title and the description
   * usually change together
   */
  const schedule = useCallback(() => {
    if (Platform.OS !== 'ios' || isScheduledRef.current) return;
    isScheduledRef.current = true;
    queueMicrotask(() => {
      isScheduledRef.current = false;
      const options = optionsRef.current;
      if (!isMountedRef.current || options.isHidden) return;

      const { title, description } = partsRef.current;
      const text =
        options.label ??
        [title, description].filter((part) => part !== undefined).join(', ');
      if (text === '' || text === lastAnnouncedRef.current) return;

      lastAnnouncedRef.current = text;
      AccessibilityInfo.announceForAccessibilityWithOptions(text, {
        // An assertive toast interrupts; a polite one waits its turn
        queue: !options.isAssertive,
      });
    });
  }, []);

  const setAnnouncementPart = useCallback(
    (part: ToastAnnouncementPart, text: string | undefined) => {
      if (partsRef.current[part] === text) return;
      partsRef.current[part] = text;
      schedule();
    },
    [schedule]
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Also when the toast comes out from behind the front toast, or gets a
  // new label
  useEffect(() => {
    if (!isHidden) schedule();
  }, [isHidden, label, schedule]);

  return setAnnouncementPart;
}

// --------------------------------------------------

/**
 * A text only crossfades when its previous change is at least this long
 * ago, in milliseconds
 */
const TEXT_TRANSITION_MIN_INTERVAL = 400;

/**
 * Key for a text part (title, description) that crossfades when its text
 * changes.
 *
 * The key changes, which mounts a new element that fades in over the old
 * one, only when the text changes together with the toast itself
 * (`updateVersion`: `toast.update()`, a promise toast that settles). A text
 * that changes on its own, such as a percentage the component keeps in its
 * state, keeps the key and is swapped in place: it would otherwise fade in
 * again on every change.
 */
export function useTextTransitionKey(
  text: string | undefined,
  updateVersion: number | undefined
): number {
  const stateRef = useRef({ text, updateVersion, key: 0, changedAt: 0 });
  const state = stateRef.current;

  if (text !== state.text) {
    const now = Date.now();
    // Not when the text changed a moment ago: a stream of updates (a
    // percentage, a counter) would restart the fade again and again and
    // the text would never be fully visible
    if (
      updateVersion !== state.updateVersion &&
      now - state.changedAt >= TEXT_TRANSITION_MIN_INTERVAL
    ) {
      state.key += 1;
    }
    state.changedAt = now;
  }
  state.text = text;
  state.updateVersion = updateVersion;

  return state.key;
}
