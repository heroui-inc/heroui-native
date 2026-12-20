import { Platform } from 'nitro-ui-core'
import { Appearance } from 'nitro-ui-renderer'
import { Uniwind, useUniwind } from 'uniwind'

/** The React Native example's palettes (example/src/app/(home)/themes/index.tsx). */
export const THEMES = [
  { id: 'default', name: 'Default', light: 'light', dark: 'dark', gradient: ['#5DA2E7', '#0900FF'] },
  { id: 'lavender', name: 'Lavender', light: 'lavender-light', dark: 'lavender-dark', gradient: ['#EF84F6', '#7B00FF'] },
  { id: 'mint', name: 'Mint', light: 'mint-light', dark: 'mint-dark', gradient: ['#52DEBE', '#208976'] },
  { id: 'sky', name: 'Sky', light: 'sky-light', dark: 'sky-dark', gradient: ['#5DD6E7', '#0062FF'] },
] as const

export type AppTheme = (typeof THEMES)[number]
type ThemeName = AppTheme['light'] | AppTheme['dark']

function setTheme(name: ThemeName, isDark: boolean) {
  Uniwind.setTheme(name)
  // iOS: keeps the native navigation bar and system UI in the same mode as the palette.
  // Android: switching the night mode recreates the Activity (a blank frame, then the stack
  // re-enters), so only the Uniwind theme changes, like the RN example's toggleTheme. The
  // stack's headerBackgroundColor and statusBarStyle options keep the native bits in sync.
  if (Platform.OS === 'ios') Appearance.setColorScheme(isDark ? 'dark' : 'light')
}

/** Mirrors the RN example's AppThemeContext: the palette and light/dark mode switch independently. */
export function useAppTheme() {
  const { theme } = useUniwind()
  const isDark = theme === 'dark' || theme.endsWith('-dark')
  const current = THEMES.find((option) => option.light === theme || option.dark === theme) ?? THEMES[0]

  return {
    current,
    isDark,
    selectTheme: (option: AppTheme) => setTheme(isDark ? option.dark : option.light, isDark),
    toggleTheme: () => setTheme(isDark ? current.light : current.dark, !isDark),
  }
}
