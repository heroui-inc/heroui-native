import { Platform } from 'nitro-ui-core'
import { useSafeAreaInsets } from 'nitro-ui-renderer'

/** Space under the navigation header: iOS screens start behind it, Android screens below it. */
export function useHeaderInset() {
  const insets = useSafeAreaInsets()

  return Platform.OS === 'ios' ? insets.top : 0
}
