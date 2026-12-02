import { createContext, useContext } from 'react';
import { View } from 'nitro-ui-renderer';
import { useUniwind } from 'uniwind';
import { HeroText } from '../../helpers/internal/components';
import { LIGHT_SURFACE_SHADOW } from '../surface/surface.styles';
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

const AlertContext = createContext<AlertContextValue>({ status: 'default' });

export const useAlert = () => useContext(AlertContext);

// --------------------------------------------------

function AlertBackground({ className, ...rest }: AlertBackgroundProps) {
  return <View className={alertClassNames.background({ className })} {...rest} />;
}

// --------------------------------------------------

function AlertRoot({ status = 'default', background, className, style, children, ...rest }: AlertRootProps) {
  const { theme } = useUniwind();
  // `--shadow-surface` is light-only and Uniwind's NitroUI bridge drops box-shadow, so it is applied natively.
  const isDark = theme === 'dark' || theme.endsWith('-dark');
  return (
    <AlertContext.Provider value={{ status }}>
      <View
        className={alertClassNames.root({ className })}
        style={{ cornerCurve: 'continuous', boxShadow: isDark ? undefined : LIGHT_SURFACE_SHADOW, ...style }}
        {...rest}
      >
        {background}
        {children}
      </View>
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

function AlertContent({ className, ...rest }: AlertContentProps) {
  return <View className={alertClassNames.content({ className })} {...rest} />;
}

function AlertTitle({ className, ...rest }: AlertTitleProps) {
  const { status } = useAlert();
  return <HeroText className={alertClassNames.title({ status, className })} {...rest} />;
}

function AlertDescription({ className, ...rest }: AlertDescriptionProps) {
  return <HeroText className={alertClassNames.description({ className })} {...rest} />;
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
