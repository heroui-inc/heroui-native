import { cloneElement, isValidElement, useContext, useLayoutEffect, useRef, type ReactElement, type Ref } from 'react';
import { AnimationCurve, View, processColor, type ScrollEvent, type ViewRef } from 'nitro-ui-renderer';
import { RendererContext } from '../../helpers/internal/renderer-context';
import { useCSSVariable } from 'uniwind';
import { useMergedRef } from '../../helpers/internal/hooks';
import { DEFAULT_SHADOW_SIZE, DISPLAY_NAME, GRADIENT_STOPS, SHADOW_EXIT_DURATION } from './scroll-shadow.constants';
import { scrollShadowClassNames } from './scroll-shadow.styles';
import type { ScrollShadowProps } from './scroll-shadow.types';

interface ScrollChildProps {
  ref?: Ref<ViewRef>;
  horizontal?: boolean;
  onScroll?: (event: ScrollEvent) => void;
  children?: ReactElement<{ ref?: Ref<ViewRef> }>;
}

const FILL_ACROSS = {
  vertical: { start: { top: 0, left: 0, right: 0 }, end: { bottom: 0, left: 0, right: 0 } },
  horizontal: { start: { top: 0, bottom: 0, left: 0 }, end: { top: 0, bottom: 0, right: 0 } },
} as const;

/** Linear map of `value` from [inStart, inEnd] to [outStart, outEnd], clamped. */
function interpolate(value: number, inStart: number, inEnd: number, outStart: number, outEnd: number) {
  if (inEnd === inStart) return value < inStart ? outStart : outEnd;
  const t = Math.min(1, Math.max(0, (value - inStart) / (inEnd - inStart)));
  return outStart + (outEnd - outStart) * t;
}

/** The shadow color from opaque to transparent, with the alpha eased in and out like easeGradient. */
function gradientColors(color: string | number) {
  const rgba = processColor(color) >>> 0;
  const alpha = (rgba & 0xff) / 255;
  return Array.from({ length: GRADIENT_STOPS }, (_, index) => {
    const t = index / (GRADIENT_STOPS - 1);
    const eased = t * t * (3 - 2 * t);
    return ((rgba & 0xffffff00) | Math.round(alpha * (1 - eased) * 255)) >>> 0;
  });
}

// --------------------------------------------------

function ScrollShadow(props: ScrollShadowProps) {
  const {
    ref,
    children,
    size = DEFAULT_SHADOW_SIZE,
    orientation: orientationProp,
    visibility = 'auto',
    color,
    isEnabled = true,
    animation,
    className,
    ...rest
  } = props;

  const renderer = useContext(RendererContext);
  const background = useCSSVariable('--color-background');

  const scrollView = useRef<ViewRef>(null);
  const content = useRef<ViewRef>(null);
  const startShadow = useRef<ViewRef>(null);
  const endShadow = useRef<ViewRef>(null);
  const offset = useRef(0);
  const lengths = useRef({ container: 0, content: 0 });

  const child = isValidElement<ScrollChildProps>(children) ? children : null;
  const contentChild = isValidElement(child?.props.children) ? child.props.children : null;
  const scrollViewRef = useMergedRef(scrollView, child?.props.ref);
  const contentRef = useMergedRef(content, contentChild?.props.ref);

  const orientation = orientationProp ?? (child?.props.horizontal ? 'horizontal' : 'vertical');
  const isVertical = orientation === 'vertical';
  const isAnimated = animation !== false && animation !== 'disabled';
  const [initial, active] = (typeof animation === 'object' ? animation.opacity?.value : undefined) ?? [0, 1];

  const showsStart = isEnabled && visibility !== 'none' && visibility !== 'bottom' && visibility !== 'right';
  const showsEnd = isEnabled && visibility !== 'none' && visibility !== 'top' && visibility !== 'left';

  /** Sets both shadows' opacity from the scroll position, like heroui-native's interpolations. */
  const update = (fade: boolean) => {
    const start = startShadow.current;
    const end = endShadow.current;
    if (!start || !end) return;
    const { container, content: contentLength } = lengths.current;
    const startOpacity = showsStart ? interpolate(offset.current, 0, size / 4, initial, active) : 0;
    const endOpacity = showsEnd
      ? interpolate(offset.current + container, contentLength - size / 4, contentLength, active, initial)
      : 0;
    if (fade && isAnimated) {
      start.animate(SHADOW_EXIT_DURATION, AnimationCurve.EaseOut, () => {
        start.opacity = startOpacity;
        end.opacity = endOpacity;
      });
    } else {
      start.opacity = startOpacity;
      end.opacity = endOpacity;
    }
  };

  // NitroUI has no onLayout or onContentSizeChange: read both sizes after every layout pass.
  useLayoutEffect(() => {
    const measure = () => {
      const container = scrollView.current?.getFrame();
      const inner = content.current?.getFrame();
      if (!container) return;
      lengths.current = {
        container: isVertical ? container.height : container.width,
        content: inner ? (isVertical ? inner.height : inner.width) : 0,
      };
      update(false);
    };
    measure();
    return renderer?.addLayoutListener(measure);
  });

  // A prop change that hides a shadow fades it out.
  useLayoutEffect(() => {
    update(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showsStart, showsEnd]);

  if (!child) return null;

  const onScroll = (event: ScrollEvent) => {
    offset.current = isVertical ? event.contentOffset.y : event.contentOffset.x;
    update(false);
    child.props.onScroll?.(event);
  };

  const scrollable = cloneElement(
    child,
    { ref: scrollViewRef, onScroll },
    contentChild ? cloneElement(contentChild, { ref: contentRef }) : child.props.children
  );

  const colors = gradientColors(color ?? (typeof background === 'string' || typeof background === 'number' ? background : 'transparent'));
  const fill = FILL_ACROSS[orientation];
  const thickness = isVertical ? { height: size } : { width: size };

  return (
    <View ref={ref} className={scrollShadowClassNames.root({ className })} {...rest}>
      {scrollable}
      {/* Later siblings draw on top; the shadows let touches through to the scroll view. */}
      <View
        ref={startShadow}
        isUserInteractionEnabled={false}
        layout={{ position: 'absolute', ...fill.start, ...thickness }}
        style={{
          background: {
            type: 'linear-gradient',
            colors,
            start: isVertical ? { x: 0.5, y: 0 } : { x: 0, y: 0.5 },
            end: isVertical ? { x: 0.5, y: 1 } : { x: 1, y: 0.5 },
          },
        }}
      />
      <View
        ref={endShadow}
        isUserInteractionEnabled={false}
        layout={{ position: 'absolute', ...fill.end, ...thickness }}
        style={{
          background: {
            type: 'linear-gradient',
            colors,
            start: isVertical ? { x: 0.5, y: 1 } : { x: 1, y: 0.5 },
            end: isVertical ? { x: 0.5, y: 0 } : { x: 0, y: 0.5 },
          },
        }}
      />
    </View>
  );
}

// --------------------------------------------------

ScrollShadow.displayName = DISPLAY_NAME.SCROLL_SHADOW;

/**
 * ScrollShadow component
 *
 * @component ScrollShadow - Wraps a NitroUI ScrollView and fades its edges with gradient shadows
 * in the theme's background color. With `visibility="auto"` a shadow shows only where content is
 * scrolled out of view. The scroll view's single child must be its ScrollViewContent, which is
 * measured to find the end of the content.
 */
export default ScrollShadow;
