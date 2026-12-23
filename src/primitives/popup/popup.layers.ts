import { BackHandler, type NativeEventSubscription } from 'react-native';

/** What asked a popup to close without one of its own controls */
export type PopupDismissReason = 'outside' | 'back' | 'escape';

export interface PopupLayerEntry {
  dismiss: (reason: PopupDismissReason) => void;
}

/**
 * Open popups in the order they opened. Only the last one reacts to the
 * Android back button, so a Select inside a Dialog closes before the
 * Dialog, and a sub-menu card before its menu.
 */
const layers: PopupLayerEntry[] = [];

let backSubscription: NativeEventSubscription | null = null;

function handleBackPress() {
  const top = layers[layers.length - 1];
  if (!top) {
    return false;
  }
  // A popup that cannot be dismissed still keeps the press: it is modal
  top.dismiss('back');
  return true;
}

function subscribeToBack() {
  backSubscription?.remove();
  backSubscription = null;
  if (layers.length > 0) {
    // React Native calls the newest handler first: subscribing again on
    // every open keeps the popups ahead of handlers a screen added since
    backSubscription = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress
    );
  }
}

/** Adds an open popup to the stack; the returned function removes it */
export function pushPopupLayer(layer: PopupLayerEntry): () => void {
  layers.push(layer);
  subscribeToBack();

  return () => {
    const index = layers.indexOf(layer);
    if (index !== -1) {
      layers.splice(index, 1);
      subscribeToBack();
    }
  };
}

/** Tests only */
export function getPopupLayerCount() {
  return layers.length;
}
