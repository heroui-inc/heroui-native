import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { PopupPortalProps } from '../../../primitives/popup';
import * as PopupPrimitives from '../../../primitives/popup';
import { useIsInPortalScope } from '../../../primitives/portal/portal';
import {
  isFullWindow,
  OverlayLayer,
  type FullWindowProp,
} from '../components/full-window-overlay';
import { useSignal } from '../store';

export interface PopupStyledPortalProps
  extends Omit<PopupPortalProps, 'inPlace'> {
  /**
   * Render in the iOS full-window overlay, above native modals and their
   * headers. `true`, or options for the overlay.
   * @default false
   * @platform ios
   */
  fullWindow?: FullWindowProp;
  /**
   * What screen readers call the area around the content that closes the
   * popup
   * @default 'Dismiss'
   */
  dismissLabel?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * The portal of every popup: the overlay layer (full window, portal scope
 * or above native sheets) and the popup's own layer, which closes it on an
 * outside press. In the bottom-sheet presentation the sheet presents
 * natively, so the children render in place.
 */
export function PopupPortal({
  className,
  style,
  children,
  hostName,
  fullWindow = false,
  dismissLabel,
  ...props
}: PopupStyledPortalProps) {
  const store = PopupPrimitives.usePopupStore();
  const isInPortalScope = useIsInPortalScope() && hostName === undefined;

  const presentation = useSignal(store.config, (config) => config.presentation);

  if (presentation === 'bottom-sheet') {
    return (
      <PopupPrimitives.Portal hostName={hostName} {...props}>
        {children}
      </PopupPrimitives.Portal>
    );
  }

  return (
    <PopupPrimitives.Portal
      hostName={hostName}
      inPlace={isFullWindow(fullWindow)}
      {...props}
    >
      <OverlayLayer fullWindow={fullWindow} isInPortalScope={isInPortalScope}>
        <PopupPrimitives.Layer
          className={className}
          style={style}
          dismissLabel={dismissLabel}
        >
          {children}
        </PopupPrimitives.Layer>
      </OverlayLayer>
    </PopupPrimitives.Portal>
  );
}
