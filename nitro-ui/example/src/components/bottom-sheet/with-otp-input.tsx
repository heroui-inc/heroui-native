// Mirrors example/src/components/bottom-sheet/with-otp-input.tsx from the React Native example.
// Toast isn't ported to NitroUI yet: a status line in the sheet stands in for the RN example's toasts.
import { useCallback, useEffect, useRef, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import {
  Avatar,
  BottomSheet,
  Button,
  Description,
  InputOTP,
  Label,
  Text,
  cn,
  type BottomSheetRef,
  type InputOTPRef,
} from 'heroui-nitro'

const PHONE_NUMBER = '+12345678900'

/** Formats a phone number for display. */
const formatPhoneNumber = (phone: string): string => {
  const match = phone.replace(/\D/g, '').match(/^(\d{1})(\d{3})(\d{3})(\d{4})$/)
  return match ? `+${match[1]} ${match[2]} ${match[3]} ${match[4]}` : phone
}

type Status = { text: string; tone: 'success' | 'warning' }

export const WithOTPInputContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)
  const otpRef = useRef<InputOTPRef>(null)
  const [otpValue, setOtpValue] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  const [status, setStatus] = useState<Status>()

  useEffect(() => {
    if (resendTimer <= 0) return undefined
    const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendTimer])

  const handleComplete = useCallback(async (_code: string) => {
    setIsVerifying(true)
    // Simulate an API call.
    await new Promise<void>((resolve) => setTimeout(() => resolve(), 1500))
    setIsVerifying(false)
    setStatus({ text: 'Phone verified: your phone number has been successfully verified.', tone: 'success' })
    setTimeout(() => {
      setOtpValue('')
      otpRef.current?.clear()
      setStatus(undefined)
    }, 2000)
  }, [])

  const handleResend = useCallback(() => {
    if (resendTimer > 0) return
    setResendTimer(60)
    setOtpValue('')
    otpRef.current?.clear()
    setStatus({ text: 'Code sent: a new verification code has been sent to your phone.', tone: 'success' })
  }, [resendTimer])

  const handleVerify = useCallback(() => {
    if (otpValue.length === 6) {
      void handleComplete(otpValue)
    } else {
      setStatus({ text: 'Incomplete code: please enter all 6 digits to continue.', tone: 'warning' })
    }
  }, [otpValue, handleComplete])

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Bottom sheet with OTP input
        </Button>
        <BottomSheet
          ref={sheetRef}
          onDidDismiss={() => {
            setOtpValue('')
            setResendTimer(0)
            setStatus(undefined)
          }}
        >
          <BottomSheet.Content>
            <BottomSheet.Body>
              <View className="gap-6 items-center">
                <Avatar size="lg" color="accent" variant="soft">
                  <Avatar.Fallback>
                    <Text className="text-2xl text-foreground font-semibold">✓</Text>
                  </Avatar.Fallback>
                </Avatar>
                <View className="gap-1 items-center px-2">
                  <Label className="text-2xl font-semibold text-center">Verify your phone number</Label>
                  <Description className="text-base text-center text-muted">We sent a verification code to</Description>
                  <Text className="text-base font-semibold text-center text-foreground mt-1">
                    {formatPhoneNumber(PHONE_NUMBER)}
                  </Text>
                </View>
                <View className="w-full items-center">
                  <InputOTP
                    ref={otpRef}
                    variant="secondary"
                    maxLength={6}
                    value={otpValue}
                    onChange={setOtpValue}
                    onComplete={handleComplete}
                  >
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
                  </InputOTP>
                </View>
                {status ? (
                  <Text className={cn('text-sm text-center', status.tone === 'success' ? 'text-success' : 'text-warning')}>
                    {status.text}
                  </Text>
                ) : null}
              </View>
            </BottomSheet.Body>
            <BottomSheet.Footer className="mt-8 gap-3">
              <Button variant="primary" onPress={handleVerify} isDisabled={isVerifying || otpValue.length !== 6}>
                {isVerifying ? 'Verifying...' : 'Verify Code'}
              </Button>
              <View className="flex-row items-center justify-center mt-2">
                <Text className="text-sm text-muted text-center">Didn't receive the code?</Text>
                <Button variant="ghost" size="sm" onPress={handleResend} isDisabled={resendTimer > 0}>
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend'}
                </Button>
              </View>
              <View className="mt-6 px-2">
                <Text className="text-xs text-muted text-center leading-5">
                  By continuing, you agree to receive SMS messages for verification. Message and data rates may apply.
                </Text>
              </View>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}
