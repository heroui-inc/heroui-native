import { Children, Fragment, useLayoutEffect, useRef, useState } from 'react';
import { AnimationCurve, Image, View, type ViewRef } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import chevronDown from '../../assets/chevron-down.svg';
import { useThemeShadow, toNativeSpring, useMergedRef } from '../../helpers/internal/hooks';
import { Render } from '../../primitives';
import {
  CONTENT_FADE_DURATION,
  DEFAULT_ICON_SIZE,
  DEFAULT_ROTATION,
  DISPLAY_NAME,
  INDICATOR_SPRING_CONFIG,
} from './accordion.constants';
import { AccordionContext, AccordionItemContext, useAccordion, useAccordionItem } from './accordion.context';
import { accordionClassNames } from './accordion.styles';
import type {
  AccordionContentProps,
  AccordionIndicatorProps,
  AccordionItemProps,
  AccordionProps,
  AccordionTriggerProps,
} from './accordion.types';

// --------------------------------------------------

/**
 * heroui-native animates the items' layout with a spring (Reanimated layout transitions).
 * NitroUI has no layout animations, so the items below an opening or closing item move at once;
 * the content fades and the chevron turns natively.
 */
function AccordionRoot(props: AccordionProps) {
  const {
    children,
    selectionMode = 'single',
    value: valueProp,
    defaultValue,
    onValueChange,
    isCollapsible = true,
    isDisabled = false,
    variant = 'default',
    hideSeparator = false,
    separatorClassName,
    animation,
    render,
    className,
    style,
    ...rest
  } = props;

  const [uncontrolled, setUncontrolled] = useState<string | string[] | undefined>(defaultValue);
  const value = valueProp !== undefined ? valueProp : uncontrolled;
  const expanded = Array.isArray(value) ? value : value === undefined ? [] : [value];

  const toggle = (item: string) => {
    const isOpen = expanded.includes(item);
    if (selectionMode === 'multiple') {
      const next = isOpen ? (isCollapsible ? expanded.filter((v) => v !== item) : expanded) : [...expanded, item];
      setUncontrolled(next);
      (onValueChange as ((value: string[]) => void) | undefined)?.(next);
      return;
    }
    const next = isOpen ? (isCollapsible ? undefined : item) : item;
    setUncontrolled(next);
    (onValueChange as ((value: string | undefined) => void) | undefined)?.(next);
  };

  const surfaceShadow = useThemeShadow('surface');

  const { container, separator } = accordionClassNames.root({ variant });
  const items = Children.toArray(children);

  return (
    <AccordionContext.Provider
      value={{
        variant,
        isDisabled,
        isAllAnimationsDisabled: animation === 'disable-all',
        isExpanded: (item) => expanded.includes(item),
        toggle,
      }}
    >
      <Render.View
        render={render}
        className={container({ className })}
        style={{
          cornerCurve: 'continuous',
          boxShadow: variant === 'surface' ? surfaceShadow : undefined,
          ...style,
        }}
        {...rest}
      >
        {items.map((child, index) => (
          <Fragment key={(child as { key?: string }).key ?? index}>
            {child}
            {!hideSeparator && index < items.length - 1 && (
              <View className={separator({ className: separatorClassName })} />
            )}
          </Fragment>
        ))}
      </Render.View>
    </AccordionContext.Provider>
  );
}

// --------------------------------------------------

function AccordionItem({ children, value, isDisabled, render, className, ...rest }: AccordionItemProps) {
  const accordion = useAccordion();
  const renderProps = { isExpanded: accordion.isExpanded(value), value };
  const content = typeof children === 'function' ? children(renderProps) : children;

  return (
    <AccordionItemContext.Provider value={{ ...renderProps, isDisabled: isDisabled ?? accordion.isDisabled }}>
      <Render.View
        render={render}
        renderState={renderProps}
        className={accordionClassNames.item({ className })}
        {...rest}
      >
        {content}
      </Render.View>
    </AccordionItemContext.Provider>
  );
}

// --------------------------------------------------

function AccordionTrigger({ render, className, ...rest }: AccordionTriggerProps) {
  const { variant, toggle } = useAccordion();
  const { value, isExpanded, isDisabled } = useAccordionItem();

  return (
    <Render.Pressable
      render={render}
      renderState={{ isExpanded, isDisabled }}
      className={accordionClassNames.trigger({ variant, isDisabled, className })}
      pressScale={false}
      isDisabled={isDisabled}
      onPress={() => toggle(value)}
      {...rest}
    />
  );
}

// --------------------------------------------------

function AccordionIndicator({
  ref,
  children,
  className,
  iconProps,
  animation,
  isAnimatedStyleActive = true,
  ...rest
}: AccordionIndicatorProps) {
  const { isAllAnimationsDisabled } = useAccordion();
  const { isExpanded } = useAccordionItem();
  const indicator = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(indicator, ref);
  const foreground = useCSSVariable('--color-foreground');

  const isAnimated = !isAllAnimationsDisabled && animation !== false && animation !== 'disabled';
  const config = typeof animation === 'object' ? animation.rotation : undefined;
  const [collapsed, expanded] = config?.value ?? DEFAULT_ROTATION;
  const spring = toNativeSpring({ ...INDICATOR_SPRING_CONFIG, ...config?.springConfig });
  const rotation = isExpanded ? expanded : collapsed;

  // Set on mount, sprung on every later change. Custom children don't rotate, like heroui-native.
  const isPlaced = useRef(false);
  useLayoutEffect(() => {
    const view = indicator.current;
    if (!view || !isAnimatedStyleActive || children) return;
    if (!isPlaced.current || !isAnimated) {
      isPlaced.current = true;
      view.setRotation(rotation);
      return;
    }
    view.animateSpring(spring.duration, spring.dampingRatio, () => view.setRotation(rotation)).startAnimation();
  }, [rotation, isAnimated, isAnimatedStyleActive, children, spring.duration, spring.dampingRatio]);

  const size = iconProps?.size ?? DEFAULT_ICON_SIZE;
  const tintColor = iconProps?.color ?? (typeof foreground === 'string' ? foreground : undefined);

  return (
    <View ref={mergedRef} className={accordionClassNames.indicator({ className })} {...rest}>
      {children ?? (
        <Image image={chevronDown} resizeMode="contain" layout={{ width: size, height: size }} style={{ tintColor }} />
      )}
    </View>
  );
}

// --------------------------------------------------

/** Mounted while its item is expanded; fades in on open and out before it unmounts on close. */
function AccordionContent({ ref, render, className, animation, ...rest }: AccordionContentProps) {
  const { variant, isAllAnimationsDisabled } = useAccordion();
  const { isExpanded } = useAccordionItem();
  const content = useRef<ViewRef>(null);
  const mergedRef = useMergedRef(content, ref);
  const [isMounted, setIsMounted] = useState(isExpanded);

  const isAnimated = !isAllAnimationsDisabled && animation !== false && animation !== 'disabled';
  const duration =
    typeof animation === 'object' && animation.duration !== undefined ? animation.duration / 1000 : CONTENT_FADE_DURATION;

  if (isExpanded && !isMounted) setIsMounted(true);

  // Content expanded from the start shows without fading; every later open fades in.
  const hasRendered = useRef(false);
  const isExpandedRef = useRef(isExpanded);
  isExpandedRef.current = isExpanded;
  useLayoutEffect(() => {
    const view = content.current;
    if (!view) return;
    const isFirst = !hasRendered.current;
    hasRendered.current = true;
    if (isExpanded) {
      if (isFirst || !isAnimated) {
        view.opacity = 1;
        return;
      }
      view.opacity = 0;
      view.animate(duration, AnimationCurve.EaseOut, () => {
        view.opacity = 1;
      }).startAnimation();
      return;
    }
    if (!isAnimated) {
      setIsMounted(false);
      return;
    }
    const exit = view.animate(duration, AnimationCurve.EaseIn, () => {
      view.opacity = 0;
    });
    // Reopened while fading out: stay mounted.
    exit.addCompletion(() => {
      if (!isExpandedRef.current) setIsMounted(false);
    });
    exit.startAnimation();
  }, [isExpanded, isMounted, isAnimated, duration]);

  if (!isMounted) return null;
  return (
    <Render.View
      ref={mergedRef}
      render={render}
      renderState={{ isExpanded }}
      className={accordionClassNames.content({ variant, className })}
      {...rest}
    />
  );
}

// --------------------------------------------------

AccordionRoot.displayName = DISPLAY_NAME.ROOT;
AccordionItem.displayName = DISPLAY_NAME.ITEM;
AccordionTrigger.displayName = DISPLAY_NAME.TRIGGER;
AccordionIndicator.displayName = DISPLAY_NAME.INDICATOR;
AccordionContent.displayName = DISPLAY_NAME.CONTENT;

/**
 * Compound Accordion component
 *
 * @component Accordion - Holds the expanded item(s); single or multiple selection, default or surface variant.
 * @component Accordion.Item - One item; its children may be a function of `{ isExpanded, value }`.
 * @component Accordion.Trigger - Toggles its item on press.
 * @component Accordion.Indicator - A chevron that turns when the item expands (or custom children).
 * @component Accordion.Content - Shown while the item is expanded.
 */
const CompoundAccordion = Object.assign(AccordionRoot, {
  Item: AccordionItem,
  Trigger: AccordionTrigger,
  Indicator: AccordionIndicator,
  Content: AccordionContent,
});

export default CompoundAccordion;
