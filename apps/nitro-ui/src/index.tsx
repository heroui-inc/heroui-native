import { useLayoutEffect } from 'react'
import { Platform } from 'nitro-ui-core'
import { Application, ViewController, Window, renderRoot } from 'nitro-ui-renderer'
import './fonts'
import { PortalProvider, ToastProvider, setDisplayScale } from 'heroui-nitro'
import { App } from './App'

/**
 * Keeps the native launch screen up until the first screen has committed, like
 * expo-splash-screen in the React Native example. The artwork is the OSS example's:
 * ios/NitroUI/SplashScreen.storyboard and the Android Theme.App.SplashScreen launch theme.
 * On Android this relies on the readiness fix in packages/nitro-ui/patches/nitro-ui-renderer@0.3.0.patch.
 */
function ReadyApp({ window }: { window: Window }) {
  useLayoutEffect(() => {
    window.hideSplashScreen()
  }, [window])
  // Mounts the `root` portal host (dialogs and other overlays render there, above everything).
  return (
    <PortalProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </PortalProvider>
  )
}

// registerApp(App) with the splash screen calls added (nitro-ui-renderer/src/registerApp.ts).
Application.registerRoot((scene) => {
  const controller = new ViewController()
  // registerApp paints the root white. On Android that flashes before the first screen in dark
  // mode, so the window's DayNight background (the splash screen's color) shows through instead.
  if (Platform.OS === 'ios') controller.view.setBackgroundColor(0xffffffff)
  const window = new Window(scene, controller)
  // Thin separators are one physical pixel, like StyleSheet.hairlineWidth.
  setDisplayScale(window.screen.displayScale)
  window.showSplashScreen('SplashScreen')
  renderRoot(<ReadyApp window={window} />, controller)
  return window
})
