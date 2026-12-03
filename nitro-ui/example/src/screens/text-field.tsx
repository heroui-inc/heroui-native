// Mirrors example/src/app/(home)/components/text-field.tsx from the React Native example.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AnimationCurve, View, useKeyboardInset, useRootContext, type ViewRef } from 'nitro-ui-renderer'
import { Description, FieldError, Input, Label, TextField, cn, usePress } from 'heroui-nitro'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { WithStateToggle } from '../components/with-state-toggle'
import { useAppTheme } from '../helpers/theme'

/** Slides the field up by 15% of the window while the keyboard is open, like the RN example's. */
const KeyboardAvoidingContainer = ({ children }: { children: ReactNode }) => {
  const view = useRef<ViewRef>(null)
  const controller = useRootContext()
  const isKeyboardOpen = useKeyboardInset() > 0
  useLayoutEffect(() => {
    const current = view.current
    if (!current) return
    const offset = isKeyboardOpen ? -controller.view.getFrame().height * 0.15 : 0
    current.animate(0.25, AnimationCurve.EaseInOut, () => current.setTranslation(0, offset, 0)).startAnimation()
  }, [isKeyboardOpen, controller])
  return <View ref={view}>{children}</View>
}

const BasicTextFieldContent = () => (
  <View className="flex-1 justify-center px-5">
    <KeyboardAvoidingContainer>
      <TextField isRequired>
        <Label>Email</Label>
        <Input placeholder="Enter your email" inputMode="email" autoCapitalize="none" />
        <Description>We'll never share your email with anyone else.</Description>
      </TextField>
    </KeyboardAvoidingContainer>
  </View>
)

const PasswordVisibilityToggle = ({ isVisible, onToggle }: { isVisible: boolean; onToggle: () => void }) => {
  const gestureRecognizers = usePress({ onPress: onToggle, scale: false })
  return (
    <View className="absolute right-4" gestureRecognizers={gestureRecognizers}>
      <Icon name={isVisible ? 'eye-slash' : 'eye'} size={16} color="field-placeholder" />
    </View>
  )
}

const TextFieldWithIconsContent = () => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  return (
    <View className="flex-1 justify-center px-5">
      <KeyboardAvoidingContainer>
        <TextField isRequired>
          <Label>Password</Label>
          <View className="w-full flex-row items-center">
            <Input className="flex-1 px-10" placeholder="Enter your password" secureTextEntry={!isPasswordVisible} />
            <View className="absolute left-3.5" isUserInteractionEnabled={false}>
              <Icon name="lock" size={16} color="field-placeholder" />
            </View>
            <PasswordVisibilityToggle isVisible={isPasswordVisible} onToggle={() => setIsPasswordVisible((v) => !v)} />
          </View>
        </TextField>
      </KeyboardAvoidingContainer>
    </View>
  )
}

const DisabledTextFieldContent = () => (
  <View className="flex-1 justify-center px-5">
    <KeyboardAvoidingContainer>
      <View className="gap-8">
        <TextField>
          <Label>Account ID</Label>
          <Input placeholder="Enter account ID" defaultValue="ACC-2024-12345" />
          <Description>Your unique account identifier</Description>
        </TextField>
        <TextField isDisabled>
          <Label>User Role</Label>
          <Input placeholder="Role assignment" defaultValue="Administrator" />
          <Description>Contact support to change your role</Description>
        </TextField>
      </View>
    </KeyboardAvoidingContainer>
  </View>
)

const TextFieldWithValidationContent = () => {
  const [isTestFieldInvalid, setIsTestFieldInvalid] = useState(false)
  const [, setTestFieldValue] = useState('')
  return (
    <WithStateToggle
      isSelected={isTestFieldInvalid}
      onSelectedChange={setIsTestFieldInvalid}
      label="Simulate Error"
      description="Toggle validation error state"
    >
      <View className="flex-1 pt-[55%]">
        <KeyboardAvoidingContainer>
          <TextField isRequired isInvalid={isTestFieldInvalid}>
            <Label>Promo Code</Label>
            <Input
              placeholder="Enter promo code"
              onTextChanged={(change) => setTestFieldValue(change.text)}
              autoCapitalize="characters"
            />
            <Description hideOnInvalid>Enter a valid code to receive discount</Description>
            <FieldError>This promo code is invalid or has expired</FieldError>
          </TextField>
        </KeyboardAvoidingContainer>
      </View>
    </WithStateToggle>
  )
}

const TextFieldWithCustomStylesContent = () => {
  const { isDark } = useAppTheme()
  return (
    <View className="flex-1 justify-center px-5">
      <KeyboardAvoidingContainer>
        <TextField>
          <Label>Gift Card Number</Label>
          <Input
            placeholder="Enter 16-digit gift card number"
            inputMode="numeric"
            maxLength={16}
            className={cn('border-[0.5px] border-neutral-900 bg-background rounded-none', isDark && 'border-neutral-100')}
          />
          <Description>Redeem your gift card at checkout</Description>
        </TextField>
      </KeyboardAvoidingContainer>
    </View>
  )
}

const TEXT_FIELD_VARIANTS: UsageVariant[] = [
  { value: 'basic-text-field', label: 'Basic TextField', Content: BasicTextFieldContent },
  { value: 'text-field-with-icons', label: 'TextField with icons', Content: TextFieldWithIconsContent },
  { value: 'disabled-text-field', label: 'Disabled TextField', Content: DisabledTextFieldContent },
  { value: 'text-field-with-validation', label: 'TextField with validation', Content: TextFieldWithValidationContent },
  { value: 'text-field-with-custom-styles', label: 'TextField with custom styles', Content: TextFieldWithCustomStylesContent },
]

export function TextFieldScreen() {
  return <UsageVariantList data={TEXT_FIELD_VARIANTS} />
}
