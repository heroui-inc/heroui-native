import { createContext, useContext } from 'react';
import { View } from 'nitro-ui-renderer';
import { Render } from '../../primitives';
import { DEFAULT_ICON_SIZE, DISPLAY_NAME } from './alert.constants';
import { useStatusColor } from './alert.hooks';
import { alertClassNames } from './alert.styles';
import type {
  AlertBackgroundProps,
  AlertContentProps,
  AlertContextValue,
  AlertDescriptionProps,
  AlertIndicatorProps,
  AlertRootProps,
  AlertTitleProps,
} from './alert.types';
import { getStatusIcon } from './alert.utils';
import { useThemeShadow } from '../../helpers/internal/hooks';

const AlertContext = createContext<AlertContextValue>({ status: 'default' });

export const useAlert = () => useContext(AlertContext);

// --------------------------------------------------

function AlertBackground({ className, ...rest }: AlertBackgroundProps) {
  return <View className={alertClassNames.background({ className })} {...rest} />;
}

// --------------------------------------------------

function AlertRoot({ status = 'default', background, render, className, style, children, ...rest }: AlertRootProps) {
  // Uniwind's NitroUI bridge drops box-shadow, so the theme's `--surface-shadow` is applied natively.
  const surfaceShadow = useThemeShadow('surface');

  return (
    <AlertContext.Provider value={{ status }}>
      <Render.View
        render={render}
        className={alertClassNames.root({ className })}
        style={{ cornerCurve: 'continuous', boxShadow: surfaceShadow, ...style }}
        {...rest}
      >
        {background}
        {children}
      </Render.View>
    </AlertContext.Provider>
  );
}

// --------------------------------------------------

function AlertIndicator({ iconProps, className, children, ...rest }: AlertIndicatorProps) {
  const { status } = useAlert();
  const statusColor = useStatusColor(status);
  return (
    <View className={alertClassNames.indicator({ className })} {...rest}>
      {children ??
        getStatusIcon(status, {
          size: iconProps?.size ?? DEFAULT_ICON_SIZE,
          color: iconProps?.color ?? statusColor,
        })}
    </View>
  );
}

// --------------------------------------------------

function AlertContent({ render, className, ...rest }: AlertContentProps) {
  return <Render.View render={render} className={alertClassNames.content({ className })} {...rest} />;
}

function AlertTitle({ render, className, ...rest }: AlertTitleProps) {
  const { status } = useAlert();
  return <Render.Text render={render} className={alertClassNames.title({ status, className })} {...rest} />;
}

function AlertDescription({ render, className, ...rest }: AlertDescriptionProps) {
  return <Render.Text render={render} className={alertClassNames.description({ className })} {...rest} />;
}

// --------------------------------------------------

AlertRoot.displayName = DISPLAY_NAME.ROOT;
AlertBackground.displayName = DISPLAY_NAME.BACKGROUND;
AlertIndicator.displayName = DISPLAY_NAME.INDICATOR;
AlertContent.displayName = DISPLAY_NAME.CONTENT;
AlertTitle.displayName = DISPLAY_NAME.TITLE;
AlertDescription.displayName = DISPLAY_NAME.DESCRIPTION;

const Alert = Object.assign(AlertRoot, {
  Background: AlertBackground,
  Indicator: AlertIndicator,
  Content: AlertContent,
  Title: AlertTitle,
  Description: AlertDescription,
});

export default Alert;
