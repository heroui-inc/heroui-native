import type PagerView from 'react-native-pager-view';

export function getNativePager(): typeof PagerView {
  try {
    return require('react-native-pager-view').default;
  } catch {
    throw new Error(
      'Tabs.Pager requires react-native-pager-view. Install it and rebuild the app.'
    );
  }
}
