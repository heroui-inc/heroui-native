// Mirrors example/src/app/(home)/components/dialog.tsx from the React Native example.
import { Button, Dialog, FieldError, Input, Label, Text, TextField, cn } from 'heroui-nitro'
import { useRef, useState } from 'react'
import { Platform } from 'nitro-ui-core'
import { ScrollView, ScrollViewContent, View, useRootContext, useSafeAreaInsets, type TextInputRef } from 'nitro-ui-renderer'
import { DialogBlurBackdrop } from '../components/dialog-blur-backdrop'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { useAppTheme } from '../helpers/theme'

/** The RN example's `simulatePress`: a press that does nothing but feel handled. */
const simulatePress = () => {}

const BasicDialogContent = () => {
  const [basicDialogOpen, setBasicDialogOpen] = useState(false)
  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Dialog isOpen={basicDialogOpen} onOpenChange={setBasicDialogOpen}>
          <Dialog.Trigger render={<Button variant="secondary" />}>Basic dialog</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content>
              <View className="size-9 items-center justify-center rounded-full bg-overlay-foreground/5 mb-4">
                <Icon name="floppy-disc" size={16} color="warning" />
              </View>
              <View className="mb-8 gap-1.5">
                <Dialog.Title>Low Disk Space</Dialog.Title>
                <Dialog.Description>
                  You are running low on disk space. Delete unnecessary files to free up space.
                </Dialog.Description>
              </View>
              <View className="flex-row justify-end gap-3">
                <Button
                  variant="tertiary"
                  className="bg-overlay-foreground/5"
                  onPress={() => setBasicDialogOpen(false)}
                >
                  Confirm
                </Button>
              </View>
              {/* Last child: NitroUI has no zIndex, so later siblings draw on top. */}
              <Dialog.Close variant="ghost" className="absolute top-3 right-2.5" />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </View>
    </View>
  )
}

const BlurBackdropDialogContent = () => {
  const [blurBackdropDialogOpen, setBlurBackdropDialogOpen] = useState(false)
  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Dialog isOpen={blurBackdropDialogOpen} onOpenChange={setBlurBackdropDialogOpen}>
          <Dialog.Trigger render={<Button variant="secondary" />}>Dialog with blur backdrop</Dialog.Trigger>
          <Dialog.Portal>
            <DialogBlurBackdrop />
            <Dialog.Content className="max-w-sm mx-auto">
              <View className="size-10 items-center justify-center rounded-full bg-overlay-foreground/5 mb-4">
                <Icon name="trash" size={16} color="danger" />
              </View>
              <View className="mb-8 gap-1">
                <Dialog.Title>Delete product</Dialog.Title>
                <Dialog.Description>
                  Are you sure you want to delete this product? This action cannot be undone.
                </Dialog.Description>
              </View>
              <View className="gap-3">
                <Button variant="danger" onPress={simulatePress}>
                  Delete
                </Button>
                <Button
                  variant="tertiary"
                  className="bg-overlay-foreground/5"
                  onPress={() => setBlurBackdropDialogOpen(false)}
                >
                  Cancel
                </Button>
              </View>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </View>
    </View>
  )
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** The form and its validation; the fields own their text, so a reset clears them through their refs. */
const UpdateProfileDialogForm = ({ onClose }: { onClose: () => void }) => {
  const nameRef = useRef<TextInputRef>(null)
  const emailRef = useRef<TextInputRef>(null)
  const name = useRef('')
  const email = useRef('')
  const [nameError, setNameError] = useState('')
  const [emailError, setEmailError] = useState('')
  const controller = useRootContext()
  const insets = useSafeAreaInsets()
  const insetTop = insets.top + 12
  const maxTextInputDialogHeight = (controller.view.getFrame().height - insetTop) / 2

  const reset = () => {
    nameRef.current?.setText('')
    emailRef.current?.setText('')
    name.current = ''
    email.current = ''
    setNameError('')
    setEmailError('')
  }

  const handleSubmit = () => {
    let hasError = false
    const trimmedName = name.current.trim()
    if (!trimmedName) {
      setNameError('Name is required')
      hasError = true
    } else if (trimmedName.length < 2) {
      setNameError('Name must be at least 2 characters')
      hasError = true
    } else {
      setNameError('')
    }
    if (!email.current.trim()) {
      setEmailError('Email is required')
      hasError = true
    } else if (!EMAIL_PATTERN.test(email.current)) {
      setEmailError('Please enter a valid email address')
      hasError = true
    } else {
      setEmailError('')
    }
    if (!hasError) {
      simulatePress()
      reset()
    }
  }

  const handleCancel = () => {
    reset()
    onClose()
  }

  return (
    <Dialog.Content className="bg-surface" layout={{ marginTop: insetTop, height: maxTextInputDialogHeight }}>
      <View className="items-end">
        <Dialog.Close />
      </View>
      <Dialog.Title className="mb-6">Update Profile</Dialog.Title>
      <View className="flex-1">
        <ScrollView>
          <ScrollViewContent>
            {/* Uniwind styles NitroUI's ScrollView but not ScrollViewContent: the classes go on a View inside. */}
            <View className="gap-5 px-0.5">
              <TextField isRequired isInvalid={!!nameError}>
                <Label isInvalid={false}>Full Name</Label>
                <Input
                  ref={nameRef}
                  variant="secondary"
                  placeholder="Enter your name"
                  onTextChanged={(change) => {
                    name.current = change.text
                    if (nameError) setNameError('')
                  }}
                  autoCapitalize="words"
                  autoCorrect
                  autoFocus
                  isInvalid={false}
                  selectionColorClassName="accent-muted"
                />
                <FieldError>{nameError}</FieldError>
              </TextField>
              <TextField isRequired isInvalid={!!emailError}>
                <Label isInvalid={false}>Email Address</Label>
                <Input
                  ref={emailRef}
                  variant="secondary"
                  placeholder="email@example.com"
                  onTextChanged={(change) => {
                    email.current = change.text
                    if (emailError) setEmailError('')
                  }}
                  autoCapitalize="none"
                  inputMode="email"
                  isInvalid={false}
                  selectionColorClassName="accent-muted"
                />
                <FieldError>{emailError}</FieldError>
              </TextField>
            </View>
          </ScrollViewContent>
        </ScrollView>
      </View>
      <View className="flex-row items-center justify-end gap-3 pt-3">
        <Button variant="ghost" size="sm" onPress={handleCancel}>
          Cancel
        </Button>
        <Button size="sm" onPress={handleSubmit}>
          Update Profile
        </Button>
      </View>
    </Dialog.Content>
  )
}

const TextInputDialogContent = () => {
  const [textInputDialogOpen, setTextInputDialogOpen] = useState(false)
  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Dialog isOpen={textInputDialogOpen} onOpenChange={setTextInputDialogOpen}>
          <Dialog.Trigger render={<Button variant="secondary" />}>Dialog with text input</Dialog.Trigger>
          <Dialog.Portal className="justify-start">
            <DialogBlurBackdrop />
            <UpdateProfileDialogForm onClose={() => setTextInputDialogOpen(false)} />
          </Dialog.Portal>
        </Dialog>
      </View>
    </View>
  )
}

const LOREM = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.',
  'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt.',
]
const LONG_TEXT = [...LOREM, ...LOREM].join('\n\n')

const LongContentDialogContent = () => {
  const [scrollDialogOpen, setScrollDialogOpen] = useState(false)
  const { isDark } = useAppTheme()
  const controller = useRootContext()
  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Dialog isOpen={scrollDialogOpen} onOpenChange={setScrollDialogOpen}>
          <Dialog.Trigger render={<Button variant="secondary" />}>Dialog with long content</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className={cn('bg-stone-100', isDark && 'bg-stone-950')} />
            <Dialog.Content className="rounded-2xl px-0">
              <Dialog.Close variant="ghost" className="self-end mr-4" />
              <Dialog.Title className="text-center mb-5">Upload Audio</Dialog.Title>
              {/* ScrollShadow isn't ported yet: a plain scroll view of the same height. */}
              <View className="mb-4" layout={{ height: controller.view.getFrame().height * 0.35 }}>
                <ScrollView>
                  <ScrollViewContent>
                    {/* Uniwind styles NitroUI's ScrollView but not ScrollViewContent: the classes go on a View inside. */}
                    <View className="px-6">
                      <Text className="text-foreground/80 text-center">{LONG_TEXT}</Text>
                    </View>
                  </ScrollViewContent>
                </ScrollView>
              </View>
              <Button variant="secondary" className="self-center" onPress={() => setScrollDialogOpen(false)}>
                Agree to Terms
              </Button>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </View>
    </View>
  )
}

const DIALOG_VARIANTS_IOS: UsageVariant[] = [
  { value: 'basic-dialog', label: 'Basic dialog', Content: BasicDialogContent },
  { value: 'blur-backdrop-dialog', label: 'Dialog with blur backdrop', Content: BlurBackdropDialogContent },
  { value: 'text-input-dialog', label: 'Dialog with text input', Content: TextInputDialogContent },
  { value: 'long-content-dialog', label: 'Dialog with long content', Content: LongContentDialogContent },
]

const DIALOG_VARIANTS_ANDROID: UsageVariant[] = [
  { value: 'basic-dialog', label: 'Basic dialog', Content: BasicDialogContent },
  { value: 'text-input-dialog', label: 'Dialog with text input', Content: TextInputDialogContent },
  { value: 'long-content-dialog', label: 'Dialog with long content', Content: LongContentDialogContent },
]

export function DialogScreen() {
  return <UsageVariantList data={Platform.OS === 'ios' ? DIALOG_VARIANTS_IOS : DIALOG_VARIANTS_ANDROID} />
}
