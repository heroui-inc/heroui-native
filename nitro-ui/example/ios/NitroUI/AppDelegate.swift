import NitroUIApp
import NitroUIDev
import NitroUIRuntime
import UIKit

@main
final class AppDelegate: NitroUIAppDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    nitroUIRegisterAppModules()
    registerDevLoader()
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}
