import { useLayoutEffect } from 'react'
import { Platform } from 'nitro-ui-core'
import { Application, ViewController, Window, renderRoot } from 'nitro-ui-renderer'
import './fonts'
import { App } from './App'

/**
 * Keeps the native launch screen up until the first screen has committed, like
 * expo-splash-screen in the React Native example. The artwork is the OSS example's:
 * ios/NitroUI/SplashScreen.storyboard and the Android Theme.App.SplashScreen launch theme.
 *
 * Android: the launch theme still covers the bundle load, but the screen is not held
 * past that. NitroUI 0.3.0 keeps the Android splash until no view has a pending layout,
 * and image views here keep a stale layout request after their bitmap loads, so a held
 * splash screen never hides.
 */
const holdsSplashScreen = Platform.OS === 'ios'

function ReadyApp({ window }: { window: Window }) {
  useLayoutEffect(() => {
    if (holdsSplashScreen) window.hideSplashScreen()
  }, [window])
  return <App />
}

// registerApp(App) with the splash screen calls added (nitro-ui-renderer/src/registerApp.ts).
Application.registerRoot((scene) => {
  const controller = new ViewController()
  controller.view.setBackgroundColor(0xffffffff)
  const window = new Window(scene, controller)
  if (holdsSplashScreen) window.showSplashScreen('SplashScreen')
  renderRoot(<ReadyApp window={window} />, controller)
  return window
})
