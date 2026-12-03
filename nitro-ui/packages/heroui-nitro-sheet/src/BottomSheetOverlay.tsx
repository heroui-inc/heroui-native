import { View, type ViewProps } from 'nitro-ui-renderer'

/**
 * Content drawn above presented sheets. It renders in place for now; a window-level overlay is
 * PARITY.md Phase 4.
 */
export const BottomSheetOverlay = ({ layout, ...rest }: ViewProps & { className?: string }) => (
  <View layout={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, ...layout }} {...rest} />
)
