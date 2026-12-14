import { forwardRef } from 'react';
import {
  HeroText,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import type { ViewRef } from '../../helpers/internal/types';
import * as AlertPrimitives from '../../primitives/alert';
import type * as AlertPrimitiveTypes from '../../primitives/alert/alert.types';
import { DISPLAY_NAME } from './alert.constants';
import { alertClassNames, alertStyleSheet } from './alert.styles';
import type {
  AlertBackgroundProps,
  AlertContentProps,
  AlertDescriptionProps,
  AlertIconProps,
  AlertIndicatorProps,
  AlertRootProps,
  AlertTitleProps,
} from './alert.types';
import { getStatusIcon } from './alert.utils';

const useAlert = AlertPrimitives.useRootContext;

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the alert
 * surface. With no `children`, the active library theme decides the default
 * content: `glass` renders a `GlassView` blur layer; other themes render
 * nothing. Pass `children` to host arbitrary content (gradients, images)
 * with the container's positioning and clipping applied.
 */
const AlertBackground = forwardRef<ViewRef, AlertBackgroundProps>(
  ({ className, ...props }, ref) => {
    const backgroundClassName = alertClassNames.background({ className });

    return (
      <ThemeBackground
        ref={ref}
        className={backgroundClassName}
        fallbackColor="surface"
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const AlertRoot = forwardRef<AlertPrimitiveTypes.RootRef, AlertRootProps>(
  (props, ref) => {
    const {
      children,
      status = 'default',
      className,
      style,
      background,
      ...restProps
    } = props;

    const hasDefaultThemeBackground = useHasDefaultThemeBackground();

    const rootClassName = alertClassNames.root({ className });

    /**
     * Background layer rendered behind the alert surface.
     * - `undefined`: theme-aware default when the active theme registers
     *   default background content
     * - custom node: replaces the default layer
     * - `null`: removes the layer
     */
    const backgroundElement =
      background !== undefined ? (
        background
      ) : hasDefaultThemeBackground ? (
        <AlertBackground />
      ) : null;

    return (
      <AlertPrimitives.Root
        ref={ref}
        status={status}
        className={rootClassName}
        style={[alertStyleSheet.root, style]}
        {...restProps}
      >
        {backgroundElement}
        {children}
      </AlertPrimitives.Root>
    );
  }
);

// --------------------------------------------------

const AlertIndicator = forwardRef<
  AlertPrimitiveTypes.IndicatorRef,
  AlertIndicatorProps
>((props, ref) => {
  const { children, className, iconProps, ...restProps } = props;

  const { status } = useAlert();

  const indicatorClassName = alertClassNames.indicator({ className });

  /** The default color is the status color, as a class; `color` wins */
  const resolvedIconProps: AlertIconProps = {
    size: iconProps?.size,
    className: iconProps?.className,
    color: iconProps?.color,
    colorClassName: alertClassNames.indicatorIcon({
      status,
      className: iconProps?.colorClassName,
    }),
  };

  return (
    <AlertPrimitives.Indicator
      ref={ref}
      className={indicatorClassName}
      {...restProps}
    >
      {children ?? getStatusIcon(status, resolvedIconProps)}
    </AlertPrimitives.Indicator>
  );
});

// --------------------------------------------------

const AlertContent = forwardRef<
  AlertPrimitiveTypes.ContentRef,
  AlertContentProps
>((props, ref) => {
  const { children, className, ...restProps } = props;

  const contentClassName = alertClassNames.content({ className });

  return (
    <AlertPrimitives.Content
      ref={ref}
      className={contentClassName}
      {...restProps}
    >
      {children}
    </AlertPrimitives.Content>
  );
});

// --------------------------------------------------

const AlertTitle = forwardRef<AlertPrimitiveTypes.TitleRef, AlertTitleProps>(
  (props, ref) => {
    const { children, className, ...restProps } = props;

    const { status } = useAlert();

    const titleClassName = alertClassNames.title({ status, className });

    return (
      <AlertPrimitives.Title
        ref={ref}
        className={titleClassName}
        render={<HeroText />}
        {...restProps}
      >
        {children}
      </AlertPrimitives.Title>
    );
  }
);

// --------------------------------------------------

const AlertDescription = forwardRef<
  AlertPrimitiveTypes.DescriptionRef,
  AlertDescriptionProps
>((props, ref) => {
  const { children, className, ...restProps } = props;

  const descriptionClassName = alertClassNames.description({ className });

  return (
    <AlertPrimitives.Description
      ref={ref}
      className={descriptionClassName}
      render={<HeroText />}
      {...restProps}
    >
      {children}
    </AlertPrimitives.Description>
  );
});

// --------------------------------------------------

AlertRoot.displayName = DISPLAY_NAME.ROOT;
AlertBackground.displayName = DISPLAY_NAME.BACKGROUND;
AlertIndicator.displayName = DISPLAY_NAME.INDICATOR;
AlertContent.displayName = DISPLAY_NAME.CONTENT;
AlertTitle.displayName = DISPLAY_NAME.TITLE;
AlertDescription.displayName = DISPLAY_NAME.DESCRIPTION;

/**
 * Compound Alert component with sub-components
 *
 * @component Alert - Main container that renders a styled alert with role="alert"
 * and configurable status (default, accent, success, warning, danger).
 * Status flows to sub-components via primitive context.
 *
 * @component Alert.Background - Absolute-fill background container behind the
 * alert surface. With no children, the active library theme decides the content
 * (glass theme renders a blur layer with a surface-matched fallback). Accepts
 * children to host custom content such as gradients with the container's
 * positioning and clipping applied. Replaceable via the `background` prop.
 *
 * @component Alert.Indicator - Renders a status-appropriate icon by default.
 * Accepts custom children to override the default icon.
 * Supports iconProps (size, color, colorClassName) for customising the
 * default icon.
 *
 * @component Alert.Content - Flex-1 wrapper for Alert.Title and Alert.Description.
 *
 * @component Alert.Title - Heading text with status-based color (success, warning,
 * danger apply their respective semantic color; default and accent use foreground).
 *
 * @component Alert.Description - Body text rendered with muted color.
 *
 * Props flow from Alert to sub-components via context (status, nativeID).
 * Title and Description are connected to root via aria-labelledby / aria-describedby.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/alert
 */
const CompoundAlert = Object.assign(AlertRoot, {
  /** @optional Theme-aware background container behind the alert surface */
  Background: AlertBackground,
  /** @optional Status icon rendered as the leading visual element */
  Indicator: AlertIndicator,
  /** @optional Wrapper for title and description content */
  Content: AlertContent,
  /** @optional Primary heading with status-aware text color */
  Title: AlertTitle,
  /** @optional Secondary description with muted text color */
  Description: AlertDescription,
});

export { useAlert };
export default CompoundAlert;
