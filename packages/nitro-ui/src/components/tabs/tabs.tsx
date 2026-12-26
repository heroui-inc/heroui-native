import { useContext, useLayoutEffect, useRef, useState } from 'react';
import {
  AnimationCurve,
  ScrollView,
  ScrollViewContent,
  View,
  type ViewRef,
} from 'nitro-ui-renderer';
import { RendererContext } from '../../helpers/internal/renderer-context';
import { useCSSVariable } from 'uniwind';
import { toNativeSpring, useMergedRef } from '../../helpers/internal/hooks';
import { withAlpha } from '../../helpers/internal/utils';
import { Render } from '../../primitives';
import {
  DEFAULT_INDICATOR_SPRING_CONFIG,
  DISPLAY_NAME,
  SECONDARY_INDICATOR_HEIGHT,
  SEPARATOR_DURATION,
} from './tabs.constants';
import { TabsContext, TabsTriggerContext, useTabs, useTabsTrigger } from './tabs.context';
import { tabsClassNames } from './tabs.styles';
import type {
  TabsContentProps,
  TabsIndicatorProps,
  TabsLabelProps,
  TabsListProps,
  TabsProps,
  TabsScrollViewProps,
  TabsSeparatorProps,
  TabsTriggerProps,
} from './tabs.types';

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// --------------------------------------------------

function TabsRoot({
  children,
  value,
  onValueChange,
  variant = 'primary',
  animation,
  render,
  className,
  ...rest
}: TabsProps) {
  const triggers = useRef(new Map<string, ViewRef>()).current;
  const isAllAnimationsDisabled = animation === 'disable-all';

  return (
    <TabsContext.Provider value={{ value, onValueChange, variant, isAllAnimationsDisabled, triggers }}>
      <Render.View render={render} className={tabsClassNames.root({ className })} {...rest}>
        {children}
      </Render.View>
    </TabsContext.Provider>
  );
}

// --------------------------------------------------

function TabsList({ render, className, style, ...rest }: TabsListProps) {
  const { variant } = useTabs();
  return (
    <Render.View
      render={render}
      className={tabsClassNames.list({ variant, className })}
      style={{ cornerCurve: 'continuous', ...style }}
      {...rest}
    />
  );
}

// --------------------------------------------------

/**
 * A horizontally scrolling row of triggers. NitroUI's ScrollView has no `scrollTo`, so unlike
 * heroui-native it doesn't scroll the selected trigger into view (`scrollAlign` is not supported).
 */
function TabsScrollView({
  children,
  className,
  contentContainerClassName,
  layout,
  showsHorizontalScrollIndicator = false,
  ...rest
}: TabsScrollViewProps) {
  const { variant, triggers } = useTabs();
  const renderer = useContext(RendererContext);
  const [contentWidth, setContentWidth] = useState(0);

  // NitroUI's default layout engine (Starlight) sizes scroll content to the viewport, so the row
  // would never be wider than the scroll view. The triggers still keep their natural widths, so
  // their extent (plus the row's leading inset on the trailing side) gives the row's width.
  useLayoutEffect(() => {
    if (renderer === undefined) return undefined;
    const measure = () => {
      let start = Infinity;
      let end = 0;
      for (const trigger of triggers.values()) {
        const { x, width } = trigger.getFrame();
        start = Math.min(start, x);
        end = Math.max(end, x + width);
      }
      if (end === 0) return;
      const width = Math.ceil(end + start);
      setContentWidth((previous) => (previous === width ? previous : width));
    };
    measure();
    return renderer.addLayoutListener(measure);
  }, [renderer, triggers]);

  return (
    <ScrollView
      className={tabsClassNames.scrollView({ variant, className })}
      // In the row list it sizes to its triggers and shrinks to the list's width (`minWidth: 0`, as
      // a scroll container); NitroUI's default `flex: 1` would size it from 0 instead.
      layout={{ flex: undefined, flexGrow: 1, flexShrink: 1, minWidth: 0, flexDirection: 'row', ...layout }}
      showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
      showsVerticalScrollIndicator={false}
      {...rest}
    >
      <ScrollViewContent
        layout={{ minWidth: contentWidth }}
        className={tabsClassNames.scrollViewContentContainer({ variant, className: contentContainerClassName })}
      >
        {children}
      </ScrollViewContent>
    </ScrollView>
  );
}

// --------------------------------------------------

function TabsTrigger({ ref, children, value, isDisabled = false, render, className, ...rest }: TabsTriggerProps) {
  const { value: selectedValue, onValueChange, triggers } = useTabs();
  const trigger = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(trigger, ref);

  // The indicator measures the selected trigger's native frame.
  useLayoutEffect(() => {
    const view = trigger.current;
    if (!view) return undefined;
    triggers.set(value, view);
    return () => {
      if (triggers.get(value) === view) triggers.delete(value);
    };
  }, [triggers, value]);

  const renderProps = { isSelected: value === selectedValue, value, isDisabled };
  const content = typeof children === 'function' ? children(renderProps) : children;

  return (
    <TabsTriggerContext.Provider value={renderProps}>
      <Render.Pressable
        ref={mergedRef}
        render={render}
        renderState={{ isSelected: renderProps.isSelected, isDisabled }}
        className={tabsClassNames.trigger({ isDisabled, className })}
        pressScale={false}
        isDisabled={isDisabled}
        onPress={() => onValueChange(value)}
        {...rest}
      >
        {content}
      </Render.Pressable>
    </TabsTriggerContext.Provider>
  );
}

// --------------------------------------------------

function TabsLabel({ render, className, ...rest }: TabsLabelProps) {
  const { isSelected } = useTabsTrigger();
  return (
    <Render.Text
      render={render}
      renderState={{ isSelected }}
      className={tabsClassNames.label({ isSelected, className })}
      {...rest}
    />
  );
}

// --------------------------------------------------

/**
 * Follows the selected trigger. It must be a sibling of the triggers (inside Tabs.List or
 * Tabs.ScrollView), since it is placed with the trigger's frame in their shared parent.
 *
 * Its final frame is a plain absolute layout; a change of tab animates FLIP-style: the view
 * jumps to the new frame, is transformed back over the old one, and springs to identity.
 */
function TabsIndicator({ ref, className, style, layout, animation, ...rest }: TabsIndicatorProps) {
  const { value, variant, isAllAnimationsDisabled, triggers } = useTabs();
  const renderer = useContext(RendererContext);
  const indicator = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(indicator, ref);
  const [rect, setRect] = useState<Rect | null>(null);
  const rectRef = useRef<Rect | null>(null);

  // heroui-native's `shadow-sm shadow-surface/25`: Tailwind's small shadow in the theme's surface color at 25%.
  const surface = useCSSVariable('--color-surface');
  const shadowColor = surface === undefined ? undefined : withAlpha(surface, 0.25);

  const isAnimated = !isAllAnimationsDisabled && animation !== false && animation !== 'disabled';
  const springConfig = typeof animation === 'object' ? animation.springConfig : undefined;
  const spring = toNativeSpring({ ...DEFAULT_INDICATOR_SPRING_CONFIG, ...springConfig });

  const measure = (): Rect | null => {
    const frame = triggers.get(value)?.getFrame();
    if (!frame || frame.width === 0) return null;
    return { x: frame.x, y: frame.y, width: frame.width, height: frame.height };
  };

  const commit = (next: Rect) => {
    rectRef.current = next;
    setRect(next);
  };

  // A change of tab: wait until the selected trigger is registered and laid out, then move.
  useLayoutEffect(() => {
    let frame = 0;
    const place = () => {
      const next = measure();
      const view = indicator.current;
      if (!next || !view) {
        frame = requestAnimationFrame(place);
        return;
      }
      const prev = rectRef.current;
      commit(next);
      if (!prev || !isAnimated || (prev.x === next.x && prev.width === next.width)) return;
      const dx = prev.x + prev.width / 2 - (next.x + next.width / 2);
      const dy = variant === 'primary' ? prev.y + prev.height / 2 - (next.y + next.height / 2) : 0;
      const sx = prev.width / next.width;
      const sy = variant === 'primary' ? prev.height / next.height : 1;
      view.setTranslation(dx, dy, 0);
      view.setScale(sx, sy, 1);
      view
        .animateSpring(spring.duration, spring.dampingRatio, () => {
          view.setTranslation(0, 0, 0);
          view.setScale(1, 1, 1);
        })
        .startAnimation();
    };
    place();
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Trigger size changes (text, rotation, fonts loading): follow without animating.
  useLayoutEffect(() => {
    if (renderer === undefined) return undefined;
    return renderer.addLayoutListener(() => {
      const next = measure();
      const prev = rectRef.current;
      if (!next || !prev) return;
      if (next.x === prev.x && next.y === prev.y && next.width === prev.width && next.height === prev.height) return;
      commit(next);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderer, value]);

  const placement =
    rect === null
      ? { left: 0, top: 0, width: 0, height: 0 }
      : variant === 'primary'
        ? { left: rect.x, top: rect.y, width: rect.width, height: rect.height }
        : {
            left: rect.x,
            top: rect.y + rect.height - SECONDARY_INDICATOR_HEIGHT,
            width: rect.width,
            height: SECONDARY_INDICATOR_HEIGHT,
          };

  return (
    <View
      ref={mergedRef}
      className={tabsClassNames.indicator({ variant, className })}
      style={{
        cornerCurve: 'continuous',
        boxShadow:
          variant === 'primary' && shadowColor !== undefined
            ? [
                { offsetX: 0, offsetY: 1, blurRadius: 3, color: shadowColor },
                { offsetX: 0, offsetY: 1, blurRadius: 2, spreadDistance: -1, color: shadowColor },
              ]
            : undefined,
        opacity: rect === null ? 0 : 1,
        ...style,
      }}
      layout={{ ...layout, position: 'absolute', ...placement }}
      {...rest}
    />
  );
}

// --------------------------------------------------

function TabsSeparator({
  ref,
  betweenValues,
  isAlwaysVisible = false,
  animation,
  className,
  ...rest
}: TabsSeparatorProps) {
  const { value, isAllAnimationsDisabled } = useTabs();
  const separator = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(separator, ref);

  const isAnimated = !isAllAnimationsDisabled && animation !== false && animation !== 'disabled';
  const config = typeof animation === 'object' ? animation.opacity : undefined;
  const [hidden, shown] = config?.value ?? [0, 1];
  const duration = config?.duration !== undefined ? config.duration / 1000 : SEPARATOR_DURATION;
  const opacity = isAlwaysVisible || !betweenValues.includes(value) ? shown : hidden;

  // Set on mount, faded on every later change.
  const isPlaced = useRef(false);
  useLayoutEffect(() => {
    const view = separator.current;
    if (!view) return;
    if (!isPlaced.current || !isAnimated) {
      isPlaced.current = true;
      view.opacity = opacity;
      return;
    }
    view
      .animate(duration, AnimationCurve.EaseInOut, () => {
        view.opacity = opacity;
      })
      .startAnimation();
  }, [opacity, isAnimated, duration]);

  return <View ref={mergedRef} className={tabsClassNames.separator({ className })} {...rest} />;
}

// --------------------------------------------------

function TabsContent({ value, className, ...rest }: TabsContentProps) {
  const { value: selectedValue } = useTabs();
  if (value !== selectedValue) return null;
  return <View className={tabsClassNames.content({ className })} {...rest} />;
}

// --------------------------------------------------

TabsRoot.displayName = DISPLAY_NAME.ROOT;
TabsList.displayName = DISPLAY_NAME.LIST;
TabsScrollView.displayName = DISPLAY_NAME.SCROLL_VIEW;
TabsTrigger.displayName = DISPLAY_NAME.TRIGGER;
TabsLabel.displayName = DISPLAY_NAME.LABEL;
TabsIndicator.displayName = DISPLAY_NAME.INDICATOR;
TabsSeparator.displayName = DISPLAY_NAME.SEPARATOR;
TabsContent.displayName = DISPLAY_NAME.CONTENT;

/**
 * Compound Tabs component
 *
 * @component Tabs - Holds the selected value and the variant.
 * @component Tabs.List - The row of triggers.
 * @component Tabs.ScrollView - A horizontally scrolling row inside Tabs.List.
 * @component Tabs.Trigger - Selects its tab on press.
 * @component Tabs.Label - The trigger's text.
 * @component Tabs.Indicator - Follows the selected trigger.
 * @component Tabs.Separator - A divider between two triggers, hidden while either is selected.
 * @component Tabs.Content - Shown while its tab is selected.
 */
const CompoundTabs = Object.assign(TabsRoot, {
  List: TabsList,
  ScrollView: TabsScrollView,
  Trigger: TabsTrigger,
  Label: TabsLabel,
  Indicator: TabsIndicator,
  Separator: TabsSeparator,
  Content: TabsContent,
});

export default CompoundTabs;
