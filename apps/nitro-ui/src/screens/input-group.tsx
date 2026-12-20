// Mirrors example/src/app/(home)/components/input-group.tsx from the React Native example.
import { Fragment, useRef, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import {
  BottomSheet,
  Description,
  InputGroup,
  Label,
  Separator,
  Text,
  TextField,
  usePress,
  type BottomSheetRef,
} from 'heroui-nitro'
import { Icon } from '../components/icon'
import { KeyboardAvoidingContainer } from '../components/keyboard-avoiding-container'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

type DialCodeOption = {
  value: string
  label: string
  flag: string
  code: string
}

const DIAL_CODES: DialCodeOption[] = [
  { value: 'US', label: 'United States', flag: '🇺🇸', code: '+1' },
  { value: 'GB', label: 'United Kingdom', flag: '🇬🇧', code: '+44' },
  { value: 'CA', label: 'Canada', flag: '🇨🇦', code: '+1' },
  { value: 'AU', label: 'Australia', flag: '🇦🇺', code: '+61' },
  { value: 'DE', label: 'Germany', flag: '🇩🇪', code: '+49' },
  { value: 'FR', label: 'France', flag: '🇫🇷', code: '+33' },
  { value: 'JP', label: 'Japan', flag: '🇯🇵', code: '+81' },
  { value: 'IN', label: 'India', flag: '🇮🇳', code: '+91' },
  { value: 'BR', label: 'Brazil', flag: '🇧🇷', code: '+55' },
  { value: 'MX', label: 'Mexico', flag: '🇲🇽', code: '+52' },
]

// ------------------------------------------------------------------------------

const PasswordVisibilityToggle = ({ isVisible, onToggle }: { isVisible: boolean; onToggle: () => void }) => {
  const gestureRecognizers = usePress({ onPress: onToggle, scale: false })
  return (
    <View gestureRecognizers={gestureRecognizers}>
      <Icon name={isVisible ? 'eye-slash' : 'eye'} size={16} color="field-placeholder" />
    </View>
  )
}

const BasicInputGroupContent = () => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)

  return (
    <View className="flex-1 justify-center px-5">
      <KeyboardAvoidingContainer>
        <InputGroup>
          <InputGroup.Prefix isDecorative>
            <Icon name="lock" size={16} color="field-placeholder" />
          </InputGroup.Prefix>
          <InputGroup.Input placeholder="Enter your password" secureTextEntry={!isPasswordVisible} />
          <InputGroup.Suffix>
            {/* RN gives the toggle hitSlop={20}; NitroUI has no hitSlop. */}
            <PasswordVisibilityToggle isVisible={isPasswordVisible} onToggle={() => setIsPasswordVisible((v) => !v)} />
          </InputGroup.Suffix>
        </InputGroup>
      </KeyboardAvoidingContainer>
    </View>
  )
}

// ------------------------------------------------------------------------------

const WithPrefixOnlyContent = () => (
  <View className="flex-1 justify-center px-5">
    <KeyboardAvoidingContainer>
      <View className="gap-4">
        <InputGroup>
          <InputGroup.Prefix isDecorative>
            <Icon name="person" size={16} color="field-placeholder" />
          </InputGroup.Prefix>
          <InputGroup.Input placeholder="Username" autoCapitalize="none" autoCorrect={false} />
        </InputGroup>

        <InputGroup>
          <InputGroup.Prefix isDecorative>
            <Icon name="credit-card" size={16} color="field-placeholder" />
          </InputGroup.Prefix>
          <InputGroup.Input placeholder="4242 4242 4242 4242" inputMode="numeric" />
        </InputGroup>
      </View>
    </KeyboardAvoidingContainer>
  </View>
)

// ------------------------------------------------------------------------------

const WithSuffixOnlyContent = () => (
  <View className="flex-1 justify-center px-5">
    <KeyboardAvoidingContainer>
      <View className="gap-4">
        <InputGroup>
          <InputGroup.Input placeholder="Search products..." />
          <InputGroup.Suffix isDecorative>
            <Icon name="magnifier" size={16} color="field-placeholder" />
          </InputGroup.Suffix>
        </InputGroup>

        <InputGroup>
          <InputGroup.Input placeholder="heroui.com" autoCapitalize="none" />
          <InputGroup.Suffix isDecorative>
            <Icon name="globe" size={16} color="field-placeholder" />
          </InputGroup.Suffix>
        </InputGroup>
      </View>
    </KeyboardAvoidingContainer>
  </View>
)

// ------------------------------------------------------------------------------

const DialCodeTrigger = ({ dialCode, onPress }: { dialCode: DialCodeOption; onPress: () => void }) => {
  const gestureRecognizers = usePress({ onPress, scale: false })
  return (
    <View className="flex-row items-center gap-1" gestureRecognizers={gestureRecognizers}>
      <Text className="text-base">{dialCode.flag}</Text>
      <Text className="text-sm font-medium text-foreground">{dialCode.code}</Text>
    </View>
  )
}

const DialCodeItem = ({
  option,
  isSelected,
  onPress,
}: {
  option: DialCodeOption
  isSelected: boolean
  onPress: () => void
}) => {
  const gestureRecognizers = usePress({ onPress, scale: false })
  return (
    <View className="flex-row items-center gap-3 py-3" gestureRecognizers={gestureRecognizers}>
      <Text className="text-xl">{option.flag}</Text>
      <Text className="text-sm text-muted w-10">{option.code}</Text>
      <Text className="flex-1 text-base text-foreground">{option.label}</Text>
      {isSelected && <Icon name="check" size={16} color="accent" />}
    </View>
  )
}

const WithSelectPrefixContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)
  const [dialCode, setDialCode] = useState<DialCodeOption>(DIAL_CODES[0]!)

  return (
    <View className="flex-1 justify-center px-5">
      <KeyboardAvoidingContainer>
        <TextField isRequired>
          <Label>Phone number</Label>
          <InputGroup>
            <InputGroup.Prefix className="flex-row items-center gap-3">
              {/* heroui-nitro has no Select yet: a BottomSheet with pressable rows stands in for Select presentation="bottom-sheet". */}
              <DialCodeTrigger dialCode={dialCode} onPress={() => sheetRef.current?.present()} />
              <Separator orientation="vertical" className="h-5" />
            </InputGroup.Prefix>
            <InputGroup.Input placeholder="(555) 000-0000" inputMode="tel" />
          </InputGroup>
          <Description>We'll send a verification code to this number</Description>
        </TextField>
      </KeyboardAvoidingContainer>
      <BottomSheet ref={sheetRef}>
        <BottomSheet.Content>
          <BottomSheet.Header className="mb-2">
            <Text className="text-sm text-muted">Select country</Text>
          </BottomSheet.Header>
          <BottomSheet.Body>
            {DIAL_CODES.map((option, index) => (
              <Fragment key={option.value}>
                <DialCodeItem
                  option={option}
                  isSelected={option.value === dialCode.value}
                  onPress={() => {
                    setDialCode(option)
                    sheetRef.current?.dismiss()
                  }}
                />
                {index < DIAL_CODES.length - 1 && <Separator />}
              </Fragment>
            ))}
          </BottomSheet.Body>
        </BottomSheet.Content>
      </BottomSheet>
    </View>
  )
}

// ------------------------------------------------------------------------------

const INPUT_GROUP_VARIANTS: UsageVariant[] = [
  { value: 'basic-input-group', label: 'Basic', Content: BasicInputGroupContent },
  { value: 'with-prefix-only', label: 'With prefix only', Content: WithPrefixOnlyContent },
  { value: 'with-suffix-only', label: 'With suffix only', Content: WithSuffixOnlyContent },
  { value: 'with-select-prefix', label: 'With select prefix', Content: WithSelectPrefixContent },
]

export function InputGroupScreen() {
  return <UsageVariantList data={INPUT_GROUP_VARIANTS} />
}
