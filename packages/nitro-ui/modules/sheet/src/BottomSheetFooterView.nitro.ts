import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/BottomSheetFooterView'

/**
 * The footer slot's container. On Android it finds the sheet it is shown in when it joins the
 * window, and the sheet keeps it at its visible bottom edge while it rests below its largest
 * detent. iOS resizes the content with the detent, so there it is a plain container.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridBottomSheetFooterView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridBottomSheetFooterView' } })
export declare class BottomSheetFooterView extends View {
  public constructor()
}
