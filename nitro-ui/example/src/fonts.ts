import { registerFonts } from 'heroui-nitro-ui'
import interRegular from '../assets/fonts/Inter_400Regular.ttf'
import interMedium from '../assets/fonts/Inter_500Medium.ttf'
import interSemiBold from '../assets/fonts/Inter_600SemiBold.ttf'
import interBold from '../assets/fonts/Inter_700Bold.ttf'
import sairaRegular from '../assets/fonts/Saira_400Regular.ttf'
import sairaMedium from '../assets/fonts/Saira_500Medium.ttf'
import sairaSemiBold from '../assets/fonts/Saira_600SemiBold.ttf'
import sairaBold from '../assets/fonts/Saira_700Bold.ttf'
import snProRegular from '../assets/fonts/SNPro_400Regular.ttf'
import snProMedium from '../assets/fonts/SNPro_500Medium.ttf'
import snProSemiBold from '../assets/fonts/SNPro_600SemiBold.ttf'
import snProBold from '../assets/fonts/SNPro_700Bold.ttf'
import spaceGroteskRegular from '../assets/fonts/SpaceGrotesk_400Regular.ttf'
import spaceGroteskMedium from '../assets/fonts/SpaceGrotesk_500Medium.ttf'
import spaceGroteskSemiBold from '../assets/fonts/SpaceGrotesk_600SemiBold.ttf'
import spaceGroteskBold from '../assets/fonts/SpaceGrotesk_700Bold.ttf'

/**
 * The faces the React Native example loads with expo-font (example/src/app/_layout.tsx),
 * keyed by the family names its theme CSS uses (`--font-normal: 'Inter-Regular'`, …):
 * Inter for the default theme, SN Pro for lavender, Saira for mint, Space Grotesk for sky.
 */
registerFonts({
  'Inter-Regular': interRegular,
  'Inter-Medium': interMedium,
  'Inter-SemiBold': interSemiBold,
  'Inter-Bold': interBold,
  'SNPro-Regular': snProRegular,
  'SNPro-Medium': snProMedium,
  'SNPro-SemiBold': snProSemiBold,
  'SNPro-Bold': snProBold,
  'Saira-Regular': sairaRegular,
  'Saira-Medium': sairaMedium,
  'Saira-SemiBold': sairaSemiBold,
  'Saira-Bold': sairaBold,
  'SpaceGrotesk-Regular': spaceGroteskRegular,
  'SpaceGrotesk-Medium': spaceGroteskMedium,
  'SpaceGrotesk-SemiBold': spaceGroteskSemiBold,
  'SpaceGrotesk-Bold': spaceGroteskBold,
})
