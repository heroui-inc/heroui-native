import type { ComponentType } from 'react'
import { AlertScreen } from '../screens/alert'
import { AvatarScreen } from '../screens/avatar'
import { BottomSheetScreen } from '../screens/bottom-sheet'
import { ButtonScreen } from '../screens/button'
import { CardScreen } from '../screens/card'
import { CheckboxScreen } from '../screens/checkbox'
import { ChipScreen } from '../screens/chip'
import { CloseButtonScreen } from '../screens/close-button'
import { DialogScreen } from '../screens/dialog'
import { LinkButtonScreen } from '../screens/link-button'
import { ListGroupScreen } from '../screens/list-group'
import { SeparatorScreen } from '../screens/separator'
import { SkeletonScreen } from '../screens/skeleton'
import { SpinnerScreen } from '../screens/spinner'
import { SurfaceScreen } from '../screens/surface'
import { SwitchScreen } from '../screens/switch'
import { InputGroupScreen } from '../screens/input-group'
import { InputOTPScreen } from '../screens/input-otp'
import { RadioGroupScreen } from '../screens/radio-group'
import { SearchFieldScreen } from '../screens/search-field'
import { TagGroupScreen } from '../screens/tag-group'
import { TextAreaScreen } from '../screens/text-area'
import { TextFieldScreen } from '../screens/text-field'
import { ToastScreen } from '../screens/toast'
import { TypographyScreen } from '../screens/typography'

/**
 * Component screens in this example, a subset of example/src/helpers/data/components.ts
 * in the React Native example (same titles and order). The stack registers one route per
 * entry; add an entry here as each component is ported.
 */
export const COMPONENTS = [
  { title: 'Alert', route: 'Alert', screen: AlertScreen },
  { title: 'Avatar', route: 'Avatar', screen: AvatarScreen },
  { title: 'BottomSheet', route: 'BottomSheet', screen: BottomSheetScreen },
  { title: 'Button', route: 'Button', screen: ButtonScreen },
  { title: 'Card', route: 'Card', screen: CardScreen },
  { title: 'Checkbox', route: 'Checkbox', screen: CheckboxScreen },
  { title: 'Chip', route: 'Chip', screen: ChipScreen },
  { title: 'CloseButton', route: 'CloseButton', screen: CloseButtonScreen },
  { title: 'Dialog', route: 'Dialog', screen: DialogScreen },
  { title: 'InputGroup', route: 'InputGroup', screen: InputGroupScreen },
  { title: 'InputOTP', route: 'InputOTP', screen: InputOTPScreen },
  { title: 'LinkButton', route: 'LinkButton', screen: LinkButtonScreen },
  { title: 'ListGroup', route: 'ListGroup', screen: ListGroupScreen },
  { title: 'RadioGroup', route: 'RadioGroup', screen: RadioGroupScreen },
  { title: 'SearchField', route: 'SearchField', screen: SearchFieldScreen },
  { title: 'Separator', route: 'Separator', screen: SeparatorScreen },
  { title: 'Skeleton', route: 'Skeleton', screen: SkeletonScreen },
  { title: 'Spinner', route: 'Spinner', screen: SpinnerScreen },
  { title: 'Surface', route: 'Surface', screen: SurfaceScreen },
  { title: 'Switch', route: 'Switch', screen: SwitchScreen },
  { title: 'TagGroup', route: 'TagGroup', screen: TagGroupScreen },
  { title: 'TextArea', route: 'TextArea', screen: TextAreaScreen },
  { title: 'TextField', route: 'TextField', screen: TextFieldScreen },
  { title: 'Toast', route: 'Toast', screen: ToastScreen },
  { title: 'Typography', route: 'Typography', screen: TypographyScreen },
] as const satisfies readonly { title: string; route: string; screen: ComponentType }[]

export type ComponentRoute = (typeof COMPONENTS)[number]['route']
