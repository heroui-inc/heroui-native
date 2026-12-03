import { View, type ViewProps } from 'nitro-ui-renderer'

/**
 * Marks how much of the content the `'peek'` detent shows. The peek height is not measured from
 * it yet (PARITY.md, Phase 3); `peek` uses a 150-point fallback.
 */
export const BottomSheetPeek = (props: ViewProps & { className?: string }) => <View {...props} />
