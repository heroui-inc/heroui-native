import { I18nManager, StyleSheet } from 'react-native';
import { tv } from '../../helpers/external/utils/cn';
import { combineStyles } from '../../helpers/internal/utils';

/**
 * Toast root styles
 *
 * @note ANIMATED PROPERTIES (cannot be set via className):
 * The following properties are animated and cannot be overridden using Tailwind classes:
 * - `opacity` - Animated for visibility transitions when toasts are pushed beyond visible stack limits
 * - `transform` (translateY) - Animated for vertical position transitions when toasts are stacked, and for swipe-to-dismiss gestures
 * - `transform` (scale) - Animated for size scaling transitions when toasts are stacked (toasts behind active one are scaled down)
 * - `height` - Animated to the front toast's height while the toast is stacked behind it
 *
 * `opacity` and `transform` are animated on a wrapper view around the root, so
 * an `opacity` or `transform` set on the root combines with the animation
 * instead of replacing it. `height` is animated on the root itself.
 *
 * The root also has a Reanimated layout transition (`layout` prop), so it
 * animates to its new size when its content changes, e.g. after
 * `toast.update()`. Pass your own `layout` to replace it.
 *
 * The children are rendered in a content view that fades out while the toast
 * is stacked behind the front one. The root and its background layer stay
 * visible, so any background (gradient, image, blur, translucent color) works
 * in the stack. Padding and flex container classes set on the root (`p-*`,
 * `flex-row`, `gap-*`, `items-*`, `justify-*`) are applied to the content
 * view, so the children lay out as if they were direct children of the root.
 *
 * To customize these properties, use the `animation` prop on `Toast.Root`:
 * ```tsx
 * <Toast.Root
 *   animation={{
 *     opacity: {
 *       value: [1, 0],
 *       timingConfig: { duration: 300 }
 *     },
 *     translateY: {
 *       value: [0, 10],
 *       timingConfig: { duration: 300 }
 *     },
 *     scale: {
 *       value: [1, 0.97],
 *       timingConfig: { duration: 300 }
 *     }
 *   }}
 * />
 * ```
 *
 * To completely disable animated styles and apply your own via className or style prop,
 * set `isAnimatedStyleActive={false}` on `Toast.Root`.
 */
const root = tv({
  base: 'toast__root',
});

/**
 * Background style definition — absolute-fill container behind the toast
 * surface, hosting theme-specific layers (e.g. glass blur) or custom
 * content (gradients, images).
 */
const background = tv({
  base: 'toast__background',
});

/**
 * Indicator style definition: the slot in front of the title that holds the
 * icon, or the spinner while the toast is loading. The spinner is centered
 * on the first line of the title.
 */
const indicator = tv({
  base: 'toast__indicator',
  variants: {
    isLoading: {
      true: 'toast__indicator--loading',
      false: '',
    },
  },
  defaultVariants: {
    isLoading: false,
  },
});

const label = tv({
  base: 'toast__label',
  variants: {
    variant: {
      default: 'toast__label--variant-default',
      accent: 'toast__label--variant-accent',
      success: 'toast__label--variant-success',
      warning: 'toast__label--variant-warning',
      danger: 'toast__label--variant-danger',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const description = tv({
  base: 'toast__description',
});

const action = tv({
  base: 'toast__action',
  variants: {
    variant: {
      default: '',
      accent: '',
      success: 'toast__action--variant-success',
      warning: 'toast__action--variant-warning',
      danger: '',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

/**
 * Toast.Action's highlight color per toast variant (Button's highlight). On
 * a theme that draws its own background (e.g. glass) the default variant
 * uses a subtler color.
 */
const actionHighlight = tv({
  base: 'toast__action-highlight',
  variants: {
    variant: {
      default: 'toast__action-highlight--variant-default',
      accent: 'toast__action-highlight--variant-accent',
      success: 'toast__action-highlight--variant-success',
      warning: 'toast__action-highlight--variant-warning',
      danger: 'toast__action-highlight--variant-danger',
    },
    hasThemeBackground: {
      true: '',
    },
  },
  compoundVariants: [
    {
      variant: 'default',
      hasThemeBackground: true,
      class: 'toast__action-highlight--default-on-theme-background',
    },
  ],
  defaultVariants: {
    variant: 'default',
    hasThemeBackground: false,
  },
});

/**
 * Progress style definition: a bar along the bottom edge of the toast whose
 * indicator shrinks as the time of the toast runs out.
 *
 * The countdown scales (and, without a timer, hides) a view around the
 * indicator, so every class on the indicator applies.
 */
const progress = tv({
  slots: {
    track: 'toast__progress',
    indicator: 'toast__progress-indicator',
  },
  variants: {
    variant: {
      default: { indicator: 'toast__progress-indicator--variant-default' },
      accent: { indicator: 'toast__progress-indicator--variant-accent' },
      success: { indicator: 'toast__progress-indicator--variant-success' },
      warning: { indicator: 'toast__progress-indicator--variant-warning' },
      danger: { indicator: 'toast__progress-indicator--variant-danger' },
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export const toastClassNames = combineStyles({
  root,
  background,
  indicator,
  label,
  description,
  action,
  actionHighlight,
  progress,
});

export type ToastProgressSlots = keyof ReturnType<typeof progress>;

export const toastStyleSheet = StyleSheet.create({
  root: {
    borderCurve: 'continuous',
  },
  // The indicator shrinks towards the start edge
  /** The view the countdown scales: fills the track like the indicator */
  progressIndicator: {
    width: '100%',
    height: '100%',
    transformOrigin: I18nManager.isRTL ? 'right' : 'left',
  },
});
