import type { StackNavigationProp } from 'nitro-ui-navigation'
import type { ComponentRoute } from './helpers/components'

export type RootStackParamList = { Home: undefined; Components: undefined; Themes: undefined } & Record<ComponentRoute, undefined>

export type RootNavigation = StackNavigationProp<RootStackParamList>
