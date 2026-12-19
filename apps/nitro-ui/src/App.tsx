import { NavigationContainer, createStackNavigator } from 'nitro-ui-navigation'
import { useCSSVariable } from 'uniwind'
import interSemiBold from '../assets/fonts/Inter_600SemiBold.ttf'
import headerMoon from '../assets/icons/header-moon.svg'
import headerSun from '../assets/icons/header-sun.svg'
import { useDecodedImage } from './helpers/decoded-image'
import { useAppTheme } from './helpers/theme'
import { COMPONENTS } from './helpers/components'
import { ComponentsListScreen } from './screens/components-list'
import { HomeScreen } from './screens/home'
import { ThemesScreen } from './screens/themes'
import type { RootStackParamList } from './navigation'
import './global.css'

const Stack = createStackNavigator<RootStackParamList>()

export function App() {
  // Same as the RN example's `headerTintColor: themeColorForeground`; the native default
  // does not follow the app's theme (it stays black in dark mode on Android).
  const [foreground, background] = useCSSVariable(['--color-foreground', '--color-background'])
  const headerTintColor = typeof foreground === 'string' ? foreground : undefined
  // RN example: `headerStyle.backgroundColor` (Android) and expo-status-bar's style follow the app theme.
  const headerBackgroundColor = typeof background === 'string' ? background : undefined
  const { isDark, toggleTheme } = useAppTheme()
  // Both are decoded up front, so pushes and the first toggle show the icon in the same frame.
  const sunIcon = useDecodedImage(headerSun)
  const moonIcon = useDecodedImage(headerMoon)

  return (
    <NavigationContainer>
      <Stack.Navigator
        // Same header as the RN example (example/src/app/(home)/_layout.tsx): centered title in
        // Inter SemiBold. On Android, screens push from the right instead of the default fade.
        // `headerTitleAlign`, `headerTitleFont` and `animation` come from
        // packages/nitro-ui/patches/nitro-ui-navigation@0.3.0.patch (+ the runtime patch's slide resources).
        screenOptions={{
          headerTintColor,
          headerTitleAlign: 'center',
          headerTitleFont: interSemiBold,
          animation: 'slide_from_right',
          headerBackgroundColor,
          statusBarStyle: isDark ? 'light' : 'dark',
          // RN example: `headerRight: <ThemeToggle />` (20pt moon/sun) on every screen. Here it is a
          // native bar button (packages/nitro-ui/patches/nitro-ui-navigation@0.3.0.patch), tinted with headerTintColor.
          headerRightButton: { image: isDark ? sunIcon : moonIcon, onPress: toggleTheme },
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Home', headerShown: false }} />
        <Stack.Screen name="Components" component={ComponentsListScreen} options={{ title: 'Components' }} />
        {COMPONENTS.map(({ route, title, screen }) => (
          <Stack.Screen key={route} name={route} component={screen} options={{ title }} />
        ))}
        <Stack.Screen name="Themes" component={ThemesScreen} options={{ title: 'Themes' }} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
