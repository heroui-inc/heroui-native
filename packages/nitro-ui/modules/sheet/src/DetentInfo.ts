/** `DetentInfoEventPayload`: where the sheet is and which detent it is at. */
export interface DetentInfo {
  /** The detent index. */
  index: number
  /** The sheet's top edge, in points from the top of the screen. */
  position: number
  /** The detent's height as a fraction of the available height (`auto` and `peek` resolved). */
  detent: number
}
