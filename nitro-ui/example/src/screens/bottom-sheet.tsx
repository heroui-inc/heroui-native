// Mirrors example/src/app/(home)/components/bottom-sheet.tsx from the React Native example.
import { useCallback, useEffect, useRef, useState } from 'react'
import { TextInput, View, useKeyboardInset, type TextInputRef } from 'nitro-ui-renderer'
import { BottomSheet, Button, Text, cn, type BottomSheetRef } from 'heroui-nitro'
import { AnimatedValuesContent } from '../components/bottom-sheet/animated-values'
import { ControlledByNameContent } from '../components/bottom-sheet/controlled-by-name'
import { ScrollableWithDetentsContent } from '../components/bottom-sheet/scrollable-with-detents'
import { StackedBottomSheetContent } from '../components/bottom-sheet/stacked'
import { StickyFooterContent } from '../components/bottom-sheet/sticky-footer'
import { WithListContent } from '../components/bottom-sheet/with-list'
import { GlyphIcon } from '../components/glyph-icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { useAppTheme } from '../helpers/theme'

const BasicBottomSheetContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Basic bottom sheet
        </Button>
        <BottomSheet ref={sheetRef}>
          <BottomSheet.Content>
            <BottomSheet.Header className="mb-8 gap-2 items-center">
              <View className="size-20 mb-3 items-center justify-center rounded-full bg-green-500/10">
                <GlyphIcon family="ionicons" name="shield-checkmark" size={40} color="#22C55E" />
              </View>
              <BottomSheet.Title className="text-center">Keep yourself safe</BottomSheet.Title>
              <BottomSheet.Description className="text-center">
                Update your software to the latest version for better security and performance.
              </BottomSheet.Description>
            </BottomSheet.Header>
            <BottomSheet.Footer className="gap-3">
              <Button onPress={() => sheetRef.current?.dismiss()}>Update Now</Button>
              <Button variant="tertiary" onPress={() => sheetRef.current?.dismiss()}>
                Later
              </Button>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}

const WithBlurOverlayContent = () => {
  const { isDark } = useAppTheme()
  const sheetRef = useRef<BottomSheetRef>(null)

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Bottom sheet with blur overlay
        </Button>
        <BottomSheet
          ref={sheetRef}
          dimBlur={isDark ? 'dark' : 'system-ultra-thin-material-dark'}
          dimOpacity={0.4}
        >
          <BottomSheet.Content>
            <BottomSheet.Header className="mb-3 px-2">
              <BottomSheet.Title className="text-2xl font-semibold">Delete account?</BottomSheet.Title>
            </BottomSheet.Header>
            <BottomSheet.Body className="mb-10 gap-3 px-2">
              <BottomSheet.Description>
                If you delete your account, you won't be able to restore it or receive support.
              </BottomSheet.Description>
              <BottomSheet.Description>
                Our app will no longer be able to provide support for any of your trips, such as providing a refund or
                locking for lost items.
              </BottomSheet.Description>
              <BottomSheet.Description>For other deletion options, see our Privacy Policy.</BottomSheet.Description>
            </BottomSheet.Body>
            <BottomSheet.Footer className="gap-3">
              <Button variant="danger" onPress={() => sheetRef.current?.dismiss()}>
                Delete forever
              </Button>
              <Button variant="tertiary" onPress={() => sheetRef.current?.dismiss()}>
                Cancel
              </Button>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}

/** Dialog and Toast aren't ported to NitroUI yet: the sheet opens, the two actions explain. */
const OverlayBottomSheetContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)
  const [note, setNote] = useState<string>()

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Sheet with dialog and toast
        </Button>
        <BottomSheet ref={sheetRef} onDidDismiss={() => setNote(undefined)}>
          <BottomSheet.Content>
            <BottomSheet.Header className="mb-6 gap-2">
              <BottomSheet.Title>Presented sheet</BottomSheet.Title>
              <BottomSheet.Description>Dialog and toast stay above this sheet.</BottomSheet.Description>
              {note ? <Text className="text-sm text-warning">{note}</Text> : null}
            </BottomSheet.Header>
            <BottomSheet.Footer className="gap-3">
              <Button onPress={() => setNote('Dialog is not ported to NitroUI yet.')}>Open dialog</Button>
              <Button variant="secondary" onPress={() => setNote('Toast is not ported to NitroUI yet.')}>
                Show toast
              </Button>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}

/** heroui-native's `--field-shadow` (light themes). Uniwind's NitroUI bridge drops `box-shadow`. */
const FIELD_SHADOW = [
  { offsetX: 0, offsetY: 2, blurRadius: 4, color: 'rgba(0, 0, 0, 0.04)' },
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(0, 0, 0, 0.06)' },
  { offsetX: 0, offsetY: 0, blurRadius: 1, color: 'rgba(0, 0, 0, 0.06)' },
]

/**
 * A NitroUI text input styled like heroui-native's `Input` until TextField, Input and InputOTP are
 * ported. NitroUI's TextInput draws no background, border or radius, so the field is a container
 * with Input's own classes: the light field shadow, and the accent ring while focused (in dark
 * themes the primary field has the sheet's color, so the ring is what shows it, as in heroui-native).
 */
const SheetInput = ({
  inputRef,
  placeholder,
  variant = 'primary',
}: {
  inputRef: React.RefObject<TextInputRef | null>
  placeholder: string
  variant?: 'primary' | 'secondary'
}) => {
  const { isDark } = useAppTheme()
  const [isFocused, setFocused] = useState(false)
  // TextInput has no focus events yet: selection changes come with focus, the keyboard with both.
  const syncFocus = useCallback(() => setFocused(inputRef.current?.isFocused === true), [inputRef])
  const keyboardInset = useKeyboardInset()
  useEffect(syncFocus, [keyboardInset, syncFocus])
  return (
    <View
      className={cn(
        'input__input justify-center border-[1.5px]',
        variant === 'primary' ? 'input__input--variant-primary' : 'input__input--variant-secondary',
        isFocused ? 'border-accent' : 'border-transparent'
      )}
      style={{ boxShadow: variant === 'primary' && !isDark ? FIELD_SHADOW : undefined }}
    >
      <TextInput ref={inputRef} placeholder={placeholder} onSelectionChanged={syncFocus} />
    </View>
  )
}

const WithTextInputContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)
  const inputRef = useRef<TextInputRef>(null)

  /**
   * Stable listener. Focusing here raises the
   * keyboard with the sheet on every present.
   */
  const handleWillPresent = useCallback(() => {
    inputRef.current?.focus()
  }, [])

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Bottom sheet with autofocus input
        </Button>
        <BottomSheet ref={sheetRef} onWillPresent={handleWillPresent}>
          <BottomSheet.Content>
            <BottomSheet.Header className="mb-6 flex-row items-start justify-between gap-4">
              <View className="flex-1 gap-2">
                <BottomSheet.Title>Your email</BottomSheet.Title>
                <BottomSheet.Description>
                  The keyboard opens with the sheet. We'll send a verification code to this address.
                </BottomSheet.Description>
              </View>
              <BottomSheet.Close />
            </BottomSheet.Header>
            <BottomSheet.Body className="mb-6">
              <SheetInput inputRef={inputRef} placeholder="name@example.com" />
            </BottomSheet.Body>
            <BottomSheet.Footer>
              <Button onPress={() => sheetRef.current?.dismiss()}>Send code</Button>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}

/** InputOTP isn't ported yet: the same sheet with a single code field. */
const WithOTPInputContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)
  const inputRef = useRef<TextInputRef>(null)

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Bottom sheet with OTP input
        </Button>
        <BottomSheet ref={sheetRef}>
          <BottomSheet.Content>
            <BottomSheet.Body className="gap-6 items-center">
              <View className="size-14 items-center justify-center rounded-full bg-accent/15">
                <Text className="text-2xl text-foreground font-semibold">✓</Text>
              </View>
              <View className="gap-1 items-center px-2">
                <Text className="text-2xl font-semibold text-center text-foreground">Verify your phone number</Text>
                <Text className="text-base text-center text-muted">We sent a verification code to</Text>
                <Text className="text-base font-semibold text-center text-foreground mt-1">+1 234 567 8900</Text>
              </View>
              <View className="w-full">
                <SheetInput inputRef={inputRef} placeholder="6-digit code" variant="secondary" />
              </View>
            </BottomSheet.Body>
            <BottomSheet.Footer className="mt-8 gap-3">
              <Button onPress={() => sheetRef.current?.dismiss()}>Verify Code</Button>
              <Text className="text-xs text-muted text-center leading-5 mt-6 px-2">
                By continuing, you agree to receive SMS messages for verification. Message and data rates may apply.
              </Text>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}

const BOTTOM_SHEET_VARIANTS: UsageVariant[] = [
  { value: 'basic-bottom-sheet', label: 'Basic bottom sheet', Content: BasicBottomSheetContent },
  { value: 'with-blur-overlay', label: 'With blur overlay', Content: WithBlurOverlayContent },
  { value: 'stacked-bottom-sheets', label: 'Stacked bottom sheets', Content: StackedBottomSheetContent },
  { value: 'controlled-by-name', label: 'Controlled by name', Content: ControlledByNameContent },
  { value: 'overlay', label: 'Dialog and toast above the sheet', Content: OverlayBottomSheetContent },
  { value: 'scrollable-with-detents', label: 'Scrollable with detents', Content: ScrollableWithDetentsContent },
  { value: 'sticky-header-and-footer', label: 'Sticky header and footer', Content: StickyFooterContent },
  { value: 'animated-values', label: 'Animated with the sheet', Content: AnimatedValuesContent },
  { value: 'legend-list', label: 'List', Content: WithListContent },
  { value: 'with-text-input', label: 'Bottom sheet with autofocus input', Content: WithTextInputContent },
  { value: 'with-otp-input', label: 'Bottom sheet with OTP input', Content: WithOTPInputContent },
]

export function BottomSheetScreen() {
  return <UsageVariantList data={BOTTOM_SHEET_VARIANTS} />
}
