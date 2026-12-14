/* global jest */
// The solver and the merge rules are pure logic; Reanimated is not transformed
// in this Jest setup, so its easing factories are stubbed.
jest.mock('react-native-reanimated', () => ({
  css: { keyframes: (keyframes: object) => ({ rule: keyframes }) },
  cubicBezier: (...args: number[]) => ({
    toString: () => `cubic-bezier(${args.join(', ')})`,
  }),
  linear: (...points: number[]) => ({
    points,
    toString: () => `linear(${points.length})`,
  }),
}));

import type {
  AccordionContentAnimation,
  AccordionIndicatorAnimation,
  AccordionRootAnimation,
} from '../components/accordion/accordion.types';
import type {
  AvatarFallbackAnimation,
  AvatarImageAnimation,
} from '../components/avatar/avatar.types';
import type {
  ButtonHighlightAnimation,
  ButtonRootAnimation,
} from '../components/button/button.types';
import type { DescriptionAnimation } from '../components/description/description.types';
import type { FieldErrorRootAnimation } from '../components/field-error/field-error.types';
import type {
  InputOTPSlotCaretAnimation,
  InputOTPSlotValueAnimation,
} from '../components/input-otp/input-otp.types';
import type { MenuItemAnimation } from '../components/menu/menu.types';
import type {
  PressableFeedbackRippleAnimation,
  PressableFeedbackRootAnimation,
} from '../components/pressable-feedback/pressable-feedback.types';
import type { RadioIndicatorThumbAnimation } from '../components/radio/radio.types';
import type { ScrollShadowRootAnimation } from '../components/scroll-shadow/scroll-shadow.types';
import type {
  SelectItemAnimation,
  SelectTriggerIndicatorAnimation,
} from '../components/select/select.types';
import type { SkeletonRootAnimation } from '../components/skeleton/skeleton.types';
import type { SliderThumbAnimation } from '../components/slider/slider.types';
import type {
  SpinnerIndicatorAnimation,
  SpinnerRootAnimation,
} from '../components/spinner/spinner.types';
import type { SubMenuRootAnimation } from '../components/sub-menu/sub-menu.types';
import type {
  TabsIndicatorAnimation,
  TabsSeparatorAnimation,
} from '../components/tabs/tabs.types';
import type { ToastRootAnimation } from '../components/toast/toast.base-types';
import { VISUAL_PROPERTIES } from '../helpers/internal/motion/motion.properties';
import type {
  MotionAnimation,
  MotionDefaults,
  MotionLoopAnimation,
  MotionPresenceAnimation,
  MotionRootAnimation,
} from '../helpers/internal/motion/motion.types';
import {
  BASE_MOTION,
  isMotion,
  layerMotion,
  mergeMotion,
  resolveChannelTimings,
  type ChannelTiming,
} from '../helpers/internal/motion/motion.utils';
import { springToCurve } from '../helpers/internal/motion/spring';
import { toLoopStyle } from '../helpers/internal/motion/use-motion-loop';
import type {
  PopupDialogContentAnimation,
  PopupOverlayAnimation,
  PopupPopoverContentAnimation,
} from '../helpers/internal/types';

describe('springToCurve', () => {
  it('starts at 0 and ends exactly at 1', () => {
    const { points } = springToCurve({ duration: 300, bounce: 0.3 });
    expect(points[0]).toBe(0);
    expect(points[points.length - 1]).toBe(1);
  });

  it('does not overshoot when bounce is 0 or negative', () => {
    for (const bounce of [0, -0.06, -0.42]) {
      const { points } = springToCurve({ duration: 222, bounce });
      expect(Math.max(...points)).toBeLessThanOrEqual(1);
    }
  });

  it('overshoots when bounce is positive', () => {
    const { points } = springToCurve({ duration: 400, bounce: 0.5 });
    expect(Math.max(...points)).toBeGreaterThan(1.05);
  });

  it('runs for the settle time, which outlasts the perceived duration of a bouncy spring', () => {
    const calm = springToCurve({ duration: 300, bounce: 0 });
    const bouncy = springToCurve({ duration: 300, bounce: 0.6 });
    expect(bouncy.durationMs).toBeGreaterThan(calm.durationMs);
    expect(bouncy.durationMs).toBeGreaterThan(300);
  });

  it('returns the cached curve for the same shape', () => {
    expect(springToCurve({ duration: 250, bounce: 0.1 })).toBe(
      springToCurve({ duration: 250, bounce: 0.1 })
    );
  });
});

describe('mergeMotion', () => {
  const spring = { duration: 222, bounce: -0.06 };
  const curve = { duration: 175, easing: 'ease' as const };

  it('keeps a spring a spring when only duration changes', () => {
    expect(mergeMotion(spring, { duration: 400 })).toEqual({
      duration: 400,
      bounce: -0.06,
      delay: undefined,
    });
  });

  it('keeps the easing of a curve when only duration changes', () => {
    expect(mergeMotion(curve, { duration: 300 })).toEqual({
      duration: 300,
      easing: 'ease',
      delay: undefined,
    });
  });

  it('turns a curve into a spring when the override has bounce', () => {
    expect(mergeMotion(curve, { bounce: 0.2 })).toEqual({
      duration: 175,
      bounce: 0.2,
      delay: undefined,
    });
  });

  it('turns a spring into a curve when the override has easing', () => {
    expect(mergeMotion(spring, { easing: 'linear' })).toEqual({
      duration: 222,
      easing: 'linear',
      delay: undefined,
    });
  });
});

describe('presence per direction', () => {
  class Preset {
    duration() {
      return this;
    }
  }

  it('tells a timing from a preset', () => {
    expect(isMotion({ duration: 300, bounce: 0.5 })).toBe(true);
    expect(isMotion({})).toBe(true);
    expect(isMotion(new Preset())).toBe(false);
    expect(isMotion(Preset)).toBe(false);
    expect(isMotion(() => ({}))).toBe(false);
    expect(isMotion(undefined)).toBe(false);
  });

  it('layers a direction over the top-level timing', () => {
    expect(layerMotion(undefined, undefined)).toBeUndefined();
    expect(layerMotion(undefined, { duration: 150 })).toEqual({
      duration: 150,
    });
    // a duration alone keeps the top level's spring
    expect(
      layerMotion({ duration: 300, bounce: 0.5 }, { duration: 150 })
    ).toEqual({ duration: 150, bounce: 0.5, delay: undefined });
    // an easing turns it into a curve for that direction
    expect(
      layerMotion({ duration: 300, bounce: 0.5 }, { easing: 'ease-in' })
    ).toEqual({ duration: 300, easing: 'ease-in', delay: undefined });
  });
});

describe('resolveChannelTimings', () => {
  type Channel = 'backgroundColor' | 'transform';
  const defaults: MotionDefaults<Channel> = {
    backgroundColor: { duration: 175, easing: 'ease' },
    transform: { duration: 150, easing: 'linear' },
  };
  const find = (timings: ChannelTiming[], property: string) =>
    timings.find((t) => t.property === property);

  it('puts the channels first, on their tuned defaults', () => {
    const timings = resolveChannelTimings(defaults, undefined);
    expect(timings.slice(0, 2).map((t) => [t.property, t.duration])).toEqual([
      ['backgroundColor', 175],
      ['transform', 150],
    ]);
  });

  it('animates every other visual property on the base motion', () => {
    const timings = resolveChannelTimings(defaults, undefined);
    const properties = timings.map((t) => t.property);
    expect(properties).toHaveLength(VISUAL_PROPERTIES.length);
    expect(new Set(properties)).toEqual(new Set(VISUAL_PROPERTIES));
    const borderColor = find(timings, 'borderColor');
    expect(borderColor?.duration).toBe(BASE_MOTION.duration);
    expect(borderColor?.timingFunction).toBe('ease-out');
  });

  it('leaves layout properties out unless they are named', () => {
    const timings = resolveChannelTimings(defaults, undefined);
    expect(find(timings, 'width')).toBeUndefined();
    expect(find(timings, 'borderWidth')).toBeUndefined();
  });

  it('applies the top-level timing to every animated property', () => {
    const timings = resolveChannelTimings(defaults, { duration: 400 });
    expect(new Set(timings.map((t) => t.duration))).toEqual(new Set([400]));
  });

  it('lets a property override win over the top level', () => {
    const timings = resolveChannelTimings(defaults, {
      duration: 400,
      transform: { duration: 100 },
      borderRadius: { duration: 300 },
    });
    expect(find(timings, 'backgroundColor')?.duration).toBe(400);
    expect(find(timings, 'transform')?.duration).toBe(100);
    expect(find(timings, 'borderRadius')?.duration).toBe(300);
  });

  it('leaves out a property set to false, so it changes instantly', () => {
    const timings = resolveChannelTimings(defaults, {
      backgroundColor: false,
      borderColor: false,
    });
    expect(find(timings, 'backgroundColor')).toBeUndefined();
    expect(find(timings, 'borderColor')).toBeUndefined();
    expect(find(timings, 'transform')).toBeDefined();
  });

  it('keeps a channel that defaults to false instant until given a timing', () => {
    const thumb: MotionDefaults<'transform' | 'opacity'> = {
      transform: { duration: 250, easing: 'ease-out' },
      opacity: false,
    };
    expect(find(resolveChannelTimings(thumb, undefined), 'opacity')).toBe(
      undefined
    );
    // The top-level timing does not turn it on
    expect(
      find(resolveChannelTimings(thumb, { duration: 400 }), 'opacity')
    ).toBeUndefined();
    const fade = find(
      resolveChannelTimings(thumb, { duration: 400, opacity: { delay: 50 } }),
      'opacity'
    );
    expect([fade?.duration, fade?.delay]).toEqual([400, 50]);
  });

  it('adds a named layout property, after the visual ones', () => {
    const timings = resolveChannelTimings(defaults, {
      width: true,
      marginTop: { duration: 300 },
    });
    expect(timings.slice(-2).map((t) => [t.property, t.duration])).toEqual([
      ['width', BASE_MOTION.duration],
      ['marginTop', 300],
    ]);
  });

  it('ignores a layout property set to false and keys that are not properties', () => {
    const timings = resolveChannelTimings(defaults, {
      width: false,
      ...({ display: true } as object),
    });
    expect(find(timings, 'width')).toBeUndefined();
    expect(find(timings, 'display')).toBeUndefined();
  });

  it('runs a spring channel over its settle time', () => {
    const timings = resolveChannelTimings(defaults, {
      transform: { duration: 222, bounce: -0.06 },
    });
    expect(find(timings, 'transform')?.duration).toBe(
      springToCurve({ duration: 222, bounce: -0.06 }).durationMs
    );
  });
});

describe('animation types', () => {
  // Compile-time checks: tsc fails if an expected error disappears
  it('accepts only the keys each kind of motion uses', () => {
    const state: MotionAnimation = {
      duration: 300,
      borderColor: { duration: 400 },
      opacity: false,
      width: true,
    };
    // @ts-expect-error a visual property already animates, `true` adds nothing
    const visualTrue: MotionAnimation = { borderColor: true };
    // @ts-expect-error `display` is not a property that transitions
    const discrete: MotionAnimation = { display: { duration: 300 } };
    // @ts-expect-error a layout animation is not a CSS transition
    const presence: MotionPresenceAnimation = { opacity: { duration: 300 } };
    // @ts-expect-error a loop has one timing, no per-property keys
    const loop: MotionLoopAnimation = { transform: { duration: 300 } };
    const root: MotionRootAnimation = 'disable-all';

    expect([state, visualTrue, discrete, presence, loop, root]).toHaveLength(6);
  });

  it('types the migrated parts by their kind', () => {
    const indicator: AccordionIndicatorAnimation = {
      duration: 360,
      bounce: 0.4,
    };
    const content: AccordionContentAnimation = { duration: 300 };
    // @ts-expect-error content fades with a layout animation, not a CSS transition
    const contentOpacity: AccordionContentAnimation = { opacity: false };
    // @ts-expect-error the accordion moves its items, it has no CSS states
    const rootColor: AccordionRootAnimation = { backgroundColor: false };
    const thumb: RadioIndicatorThumbAnimation = {
      transform: { duration: 400 },
    };
    const image: AvatarImageAnimation = { opacity: { duration: 400 } };
    // @ts-expect-error the fallback only appears: no `exiting`
    const fallbackExit: AvatarFallbackAnimation = { exiting: undefined };
    const contentDirections: AccordionContentAnimation = {
      entering: { duration: 300, bounce: 0.3 },
      exiting: { duration: 100, easing: 'ease-in' },
    };
    const fallbackTiming: AvatarFallbackAnimation = {
      entering: { duration: 400 },
    };
    const rootLayout: AccordionRootAnimation = {
      layout: { duration: 300, bounce: 0 },
    };

    expect([
      indicator,
      content,
      contentOpacity,
      rootColor,
      thumb,
      image,
      fallbackExit,
      contentDirections,
      fallbackTiming,
      rootLayout,
    ]).toHaveLength(10);
  });

  it('types the loops by their kind', () => {
    const spin: SpinnerIndicatorAnimation = { duration: 1400 };
    // @ts-expect-error v1's speed multiplier is gone: set the duration
    const spinSpeed: SpinnerIndicatorAnimation = { rotation: { speed: 2 } };
    const spinnerRoot: SpinnerRootAnimation = { duration: 300 };
    const skeleton: SkeletonRootAnimation = {
      duration: 2000,
      entering: undefined,
    };
    // @ts-expect-error the loop's timing is top-level, for either variant
    const skeletonShimmer: SkeletonRootAnimation = { shimmer: {} };
    const caret: InputOTPSlotCaretAnimation = { duration: 700 };
    // @ts-expect-error the caret's values are fixed: only its timing changes
    const caretHeight: InputOTPSlotCaretAnimation = { height: {} };
    // @ts-expect-error a slot value only appears and disappears: no `layout`
    const valueLayout: InputOTPSlotValueAnimation = { layout: undefined };

    expect([
      spin,
      spinSpeed,
      spinnerRoot,
      skeleton,
      skeletonShimmer,
      caret,
      caretHeight,
      valueLayout,
    ]).toHaveLength(8);
  });
});

describe('press feedback types', () => {
  it('types the press parts by their kind', () => {
    const root: PressableFeedbackRootAnimation = {
      transform: { duration: 400, bounce: 0.3 },
    };
    // @ts-expect-error v1's scale config is gone: the value is a class
    const rootScale: PressableFeedbackRootAnimation = { scale: { value: 0.9 } };
    const button: ButtonRootAnimation = 'disable-all';
    // @ts-expect-error the `highlight` key comes with feedbackVariant="scale-highlight"
    const buttonHighlight: ButtonRootAnimation = { highlight: false };
    const highlight: ButtonHighlightAnimation = { opacity: { duration: 300 } };
    const ripple: PressableFeedbackRippleAnimation = { duration: 800 };
    // @ts-expect-error the ripple's color is a class, its shape is fixed
    const rippleColor: PressableFeedbackRippleAnimation = { opacity: {} };

    expect([
      root,
      rootScale,
      button,
      buttonHighlight,
      highlight,
      ripple,
      rippleColor,
    ]).toHaveLength(7);
  });
});

describe('popup types', () => {
  it('types the popover content, indicators and items by their kind', () => {
    const content: PopupPopoverContentAnimation = {
      duration: 300,
      bounce: 0.2,
      opacity: { duration: 100 },
    };
    const contentOff: PopupPopoverContentAnimation = false;
    const contentDirections: PopupPopoverContentAnimation = {
      entering: { duration: 300, bounce: 0.5 },
      exiting: { duration: 150, easing: 'ease-in' },
    };
    // @ts-expect-error v1's `state` is gone: `false` turns motion off
    const contentState: PopupPopoverContentAnimation = { state: 'disabled' };
    const indicator: SelectTriggerIndicatorAnimation = {
      transform: { duration: 300, easing: 'ease-out' },
    };
    const indicatorRotation: SelectTriggerIndicatorAnimation = {
      // @ts-expect-error v1's rotation values are a class (`data-[open=true]:*`)
      rotation: { value: [0, 90] },
    };
    const item: MenuItemAnimation = { backgroundColor: false };
    const itemScale: MenuItemAnimation = {
      // @ts-expect-error v1's scale value is a class (`data-[pressed=true]:*`)
      scale: { value: 0.95 },
    };
    const selectItem: SelectItemAnimation = { duration: 100 };

    expect([
      content,
      contentOff,
      contentDirections,
      contentState,
      indicator,
      indicatorRotation,
      item,
      itemScale,
      selectItem,
    ]).toHaveLength(9);
  });
});

describe('measured and presence types', () => {
  it('types Tabs, SubMenu, Slider, FieldError and Description', () => {
    const indicator: TabsIndicatorAnimation = {
      duration: 300,
      width: false,
      transform: { duration: 200, bounce: 0.2 },
    };
    const indicatorV1: TabsIndicatorAnimation = {
      // @ts-expect-error v1's per-property `{ type, config }` is one Motion now
      translateX: { type: 'spring', config: { stiffness: 1200 } },
    };
    const separator: TabsSeparatorAnimation = { opacity: { duration: 100 } };
    const thumb: SliderThumbAnimation = { duration: 200, bounce: 0.5 };
    const thumbV1: SliderThumbAnimation = {
      // @ts-expect-error v1's scale values are a class (`data-[dragging=true]:*`)
      scale: { value: [1, 0.7] },
    };
    const subMenu: SubMenuRootAnimation = { height: { duration: 400 } };
    const subMenuV1: SubMenuRootAnimation = {
      // @ts-expect-error v1's open margins are `data-[open=true]` classes
      rootContent: { marginHorizontal: -8 },
    };
    const fieldError: FieldErrorRootAnimation = {
      entering: { duration: 300, bounce: 0.3 },
      exiting: { duration: 80 },
    };
    const description: DescriptionAnimation = 'disable-all';

    expect([
      indicator,
      indicatorV1,
      separator,
      thumb,
      thumbV1,
      subMenu,
      subMenuV1,
      fieldError,
      description,
    ]).toHaveLength(9);
  });
});

describe('dialog, overlay and scroll shadow types', () => {
  it('types the popup overlays, dialog content and ScrollShadow', () => {
    const overlay: PopupOverlayAnimation = {
      entering: { duration: 300 },
    };
    const overlayV1: PopupOverlayAnimation = {
      // @ts-expect-error the overlay's strength is its color class now
      opacity: { value: [0, 0.5, 0] },
    };
    const content: PopupDialogContentAnimation = {
      entering: { duration: 350, bounce: 0.3 },
    };
    const shadow: ScrollShadowRootAnimation = { duration: 100 };
    const shadowV1: ScrollShadowRootAnimation = {
      // @ts-expect-error the shadow's opacity follows the scroll, no values
      opacity: { value: [0, 0.8] },
    };
    const shadowAll: ScrollShadowRootAnimation = 'disable-all';

    expect([
      overlay,
      overlayV1,
      content,
      shadow,
      shadowV1,
      shadowAll,
    ]).toHaveLength(6);
  });
});

describe('toast types', () => {
  it('types the toast stack, wiggle and presence', () => {
    const toast: ToastRootAnimation = {
      duration: 400,
      bounce: 0.2,
      wiggle: false,
    };
    const toastWiggle: ToastRootAnimation = { wiggle: { duration: 80 } };
    const toastStack: ToastRootAnimation = {
      // @ts-expect-error the stack's look is fixed; time it with the top level
      scale: { value: [1, 0.9] },
    };
    const toastAll: ToastRootAnimation = 'disable-all';

    expect([toast, toastWiggle, toastStack, toastAll]).toHaveLength(4);
  });
});

describe('toLoopStyle', () => {
  const keyframes = { from: { opacity: 1 }, to: { opacity: 0 } };

  it('repeats the keyframes forever, timed by a curve', () => {
    expect(
      toLoopStyle(keyframes, { duration: 500, easing: 'linear' }, 'alternate')
    ).toEqual({
      animationName: { rule: keyframes },
      animationDuration: 500,
      animationTimingFunction: 'linear',
      animationDelay: 0,
      animationIterationCount: 'infinite',
      animationDirection: 'alternate',
    });
  });

  it('reuses one keyframes rule per keyframes object', () => {
    const a = toLoopStyle(keyframes, { duration: 500 }) as {
      animationName: unknown;
    };
    const b = toLoopStyle(keyframes, { duration: 900 }) as {
      animationName: unknown;
    };
    expect(a.animationName).toBe(b.animationName);
  });

  it('runs a spring as its curve over its settle time', () => {
    const style = toLoopStyle(keyframes, { duration: 220, bounce: 0.2 });
    expect(style).toMatchObject({
      animationDuration: springToCurve({ duration: 220, bounce: 0.2 })
        .durationMs,
      animationDirection: 'normal',
    });
  });
});
