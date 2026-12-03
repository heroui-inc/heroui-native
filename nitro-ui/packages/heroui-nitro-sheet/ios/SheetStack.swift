/// The presented sheets, lowest first. Dismissing a sheet also closes every sheet presented over
/// it, which UIKit does in one animation; the stack tells each of them it is gone.

enum SheetStack {
  private final class Entry {
    weak var sheet: HybridBottomSheetView?
    init(_ sheet: HybridBottomSheetView) { self.sheet = sheet }
  }

  private static var entries: [Entry] = []

  static func push(_ sheet: HybridBottomSheetView) {
    remove(sheet)
    entries.append(Entry(sheet))
  }

  static func remove(_ sheet: HybridBottomSheetView) {
    entries.removeAll { $0.sheet == nil || $0.sheet === sheet }
  }

  /// The sheets presented over `sheet`, lowest first.
  static func above(_ sheet: HybridBottomSheetView) -> [HybridBottomSheetView] {
    guard let index = entries.firstIndex(where: { $0.sheet === sheet }) else { return [] }
    return entries[(index + 1)...].compactMap(\.sheet)
  }
}
