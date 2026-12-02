import { NavigationContainer, createStackNavigator } from 'nitro-ui-navigation'
import { useCSSVariable } from 'uniwind'
import interSemiBold from '../assets/fonts/Inter_600SemiBold.ttf'
import { useAppTheme } from './helpers/theme'
import { ButtonScreen } from './screens/button'
import { ComponentsListScreen } from './screens/components-list'
import { HomeScreen } from './screens/home'
import { ThemesScreen } from './screens/themes'
import { TypographyScreen } from './screens/typography'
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
  const { isDark } = useAppTheme()

  return (
    <NavigationContainer>
      <Stack.Navigator
        // Same header as the RN example (example/src/app/(home)/_layout.tsx): centered title in
        // Inter SemiBold. On Android, screens push from the right instead of the default fade.
        // `headerTitleAlign`, `headerTitleFont` and `animation` come from
        // patches/nitro-ui-navigation@0.3.0.patch (+ the runtime patch's slide resources).
        screenOptions={{
          headerTintColor,
          headerTitleAlign: 'center',
          headerTitleFont: interSemiBold,
          animation: 'slide_from_right',
          headerBackgroundColor,
          statusBarStyle: isDark ? 'light' : 'dark',
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Home', headerShown: false }} />
        <Stack.Screen name="Components" component={ComponentsListScreen} options={{ title: 'Components' }} />
        <Stack.Screen name="Button" component={ButtonScreen} options={{ title: 'Button' }} />
        <Stack.Screen name="Typography" component={TypographyScreen} options={{ title: 'Typography' }} />
        <Stack.Screen name="Themes" component={ThemesScreen} options={{ title: 'Themes' }} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
