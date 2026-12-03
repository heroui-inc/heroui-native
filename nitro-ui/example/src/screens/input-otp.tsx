// Mirrors example/src/app/(home)/components/input-otp.tsx from the React Native example.
// Toast isn't ported to NitroUI yet: a status line under the input stands in for the RN example's toasts.
import { useRef, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import {
  Button,
  Description,
  FieldError,
  InputOTP,
  Label,
  REGEXP_ONLY_CHARS,
  Text,
  cn,
  type InputOTPRef,
} from 'heroui-nitro'
import { WithOTPInputContent } from '../components/bottom-sheet/with-otp-input'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

/** The RN example's `simulatePress`: a press that does nothing but feel handled. */
const simulatePress = () => {}

/** The RN example's completion toast, as a line of text; the input clears a second later. */
const useCompletion = () => {
  const ref = useRef<InputOTPRef>(null)
  const [status, setStatus] = useState<string>()
  const onComplete = (code: string) => {
    setStatus(`Completed · Code: ${code}`)
    setTimeout(() => {
      ref.current?.clear()
      setStatus(undefined)
    }, 1000)
  }
  const statusLine = status ? <Text className="px-1 mt-2.5 text-sm text-success">{status}</Text> : null
  return { ref, onComplete, statusLine }
}

const SixSlots = () => (
  <>
    <InputOTP.Group>
      <InputOTP.Slot index={0} />
      <InputOTP.Slot index={1} />
      <InputOTP.Slot index={2} />
    </InputOTP.Group>
    <InputOTP.Separator />
    <InputOTP.Group>
      <InputOTP.Slot index={3} />
      <InputOTP.Slot index={4} />
      <InputOTP.Slot index={5} />
    </InputOTP.Group>
  </>
)

// ------------------------------------------------------------------------------

const BasicOTPContent = () => {
  const { ref, onComplete, statusLine } = useCompletion()
  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View>
        <Label className="px-1">Verify account</Label>
        <Description className="px-1 mb-2.5">We've sent a code to a****@gmail.com</Description>
        <InputOTP ref={ref} maxLength={6} onComplete={onComplete}>
          <SixSlots />
        </InputOTP>
        {statusLine}
        <View className="flex-row flex-wrap items-center mt-2.5">
          <Description className="px-1">Didn't receive a code?</Description>
          <Button size="sm" variant="ghost" className="px-2" onPress={simulatePress}>
            Resend code
          </Button>
        </View>
      </View>
    </View>
  )
}

// ------------------------------------------------------------------------------

const FourDigitsOTPContent = () => {
  const { ref, onComplete, statusLine } = useCompletion()
  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View className="gap-2">
        <Label className="px-1">Enter your PIN</Label>
        <InputOTP ref={ref} maxLength={4} onComplete={onComplete}>
          <InputOTP.Slot index={0} />
          <InputOTP.Slot index={1} />
          <InputOTP.Slot index={2} />
          <InputOTP.Slot index={3} />
        </InputOTP>
        {statusLine}
      </View>
    </View>
  )
}

// ------------------------------------------------------------------------------

const WithPlaceholderOTPContent = () => {
  const { ref, onComplete, statusLine } = useCompletion()
  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View className="gap-2">
        <Label className="px-1">Enter verification code</Label>
        <InputOTP ref={ref} variant="secondary" maxLength={6} onComplete={onComplete} placeholder="——————">
          <InputOTP.Group>
            {({ slots }) => (
              <>
                {slots.map((slot) => (
                  <InputOTP.Slot key={slot.index} index={slot.index} />
                ))}
              </>
            )}
          </InputOTP.Group>
        </InputOTP>
        {statusLine}
      </View>
    </View>
  )
}

// ------------------------------------------------------------------------------

const DisabledStateOTPContent = () => (
  <View className="flex-1 px-5 items-center justify-center">
    <View className="gap-2">
      <Label className="px-1" isDisabled>
        Enter verification code
      </Label>
      <InputOTP maxLength={6} isDisabled>
        <SixSlots />
      </InputOTP>
    </View>
  </View>
)

// ------------------------------------------------------------------------------

const WithValidationOTPContent = () => {
  const [value, setValue] = useState('')
  const [isInvalid, setIsInvalid] = useState(false)
  const [status, setStatus] = useState<{ text: string; tone: 'success' | 'warning' }>()

  const onSubmit = () => {
    if (value.length !== 6) {
      setStatus({ text: 'Incomplete code: please enter all 6 digits.', tone: 'warning' })
      return
    }
    if (value === '123456') {
      setStatus({ text: 'Verification successful.', tone: 'success' })
      setValue('')
      setIsInvalid(false)
    } else {
      setStatus(undefined)
      setIsInvalid(true)
    }
  }

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View className="gap-5">
        <View>
          <Label className="px-1" isInvalid={isInvalid}>
            Verify account
          </Label>
          <Description className="px-1 mb-2.5">Hint: The code is 123456</Description>
          <InputOTP value={value} onChange={setValue} maxLength={6} isInvalid={isInvalid}>
            <SixSlots />
          </InputOTP>
          <FieldError className="mt-2.5" isInvalid={isInvalid}>
            The code you entered is incorrect.
          </FieldError>
          {status ? (
            <Text className={cn('px-1 mt-2.5 text-sm', status.tone === 'success' ? 'text-success' : 'text-warning')}>
              {status.text}
            </Text>
          ) : null}
          <Button variant="secondary" className="self-start mt-5" onPress={onSubmit}>
            Submit
          </Button>
        </View>
      </View>
    </View>
  )
}

// ------------------------------------------------------------------------------

const WithPatternOTPContent = () => {
  const { ref, onComplete, statusLine } = useCompletion()
  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View>
        <Label className="mb-1">Enter code (letters only)</Label>
        <Description className="mb-3">Only alphabetic characters are allowed</Description>
        <InputOTP ref={ref} maxLength={6} onComplete={onComplete} pattern={REGEXP_ONLY_CHARS} inputMode="text">
          <SixSlots />
        </InputOTP>
        {statusLine}
      </View>
    </View>
  )
}

// ------------------------------------------------------------------------------

const CustomStylesOTPContent = () => {
  const { ref, onComplete, statusLine } = useCompletion()
  const slotClassName = (isActive: boolean) => cn('bg-transparent shadow-none w-8', isActive && 'border-0')
  return (
    <View className="flex-1 px-5 items-center justify-center">
      <InputOTP
        ref={ref}
        maxLength={6}
        placeholder="——————"
        onComplete={onComplete}
        className="w-full py-4 gap-8 rounded-3xl items-center justify-center bg-surface"
        style={{ cornerCurve: 'continuous' }}
      >
        {[0, 3].map((start) => (
          <InputOTP.Group key={start} className="gap-0">
            {({ slots }) => (
              <>
                {slots.slice(start, start + 3).map((slot) => (
                  // No field shadow: the slots sit on the card.
                  <InputOTP.Slot key={slot.index} index={slot.index} className={slotClassName(slot.isActive)} style={{ boxShadow: undefined }}>
                    <InputOTP.SlotPlaceholder />
                    <InputOTP.SlotValue className="text-2xl" />
                    <InputOTP.SlotCaret />
                  </InputOTP.Slot>
                ))}
              </>
            )}
          </InputOTP.Group>
        ))}
      </InputOTP>
      {statusLine}
    </View>
  )
}

// ------------------------------------------------------------------------------

const INPUT_OTP_VARIANTS: UsageVariant[] = [
  { value: 'basic', label: 'Basic', Content: BasicOTPContent },
  { value: 'four-digits', label: 'Four Digits', Content: FourDigitsOTPContent },
  { value: 'with-placeholder', label: 'With Placeholder', Content: WithPlaceholderOTPContent },
  { value: 'disabled', label: 'Disabled', Content: DisabledStateOTPContent },
  { value: 'with-validation', label: 'With Validation', Content: WithValidationOTPContent },
  { value: 'with-pattern', label: 'With Pattern', Content: WithPatternOTPContent },
  { value: 'custom-styles', label: 'Custom Styles', Content: CustomStylesOTPContent },
  { value: 'with-bottom-sheet', label: 'With bottom sheet', Content: WithOTPInputContent },
]

export function InputOTPScreen() {
  return <UsageVariantList data={INPUT_OTP_VARIANTS} />
}
