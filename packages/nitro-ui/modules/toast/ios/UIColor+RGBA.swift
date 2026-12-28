internal import UIKit

extension UIColor {
  /// A color from NitroUI's 0xRRGGBBAA number.
  convenience init(rgba value: Double) {
    let rgba = UInt32(truncatingIfNeeded: Int64(value))
    self.init(
      red: CGFloat((rgba >> 24) & 0xff) / 255,
      green: CGFloat((rgba >> 16) & 0xff) / 255,
      blue: CGFloat((rgba >> 8) & 0xff) / 255,
      alpha: CGFloat(rgba & 0xff) / 255
    )
  }
}
