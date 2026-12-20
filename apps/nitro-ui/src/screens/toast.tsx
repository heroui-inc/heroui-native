// Mirrors example/src/app/(home)/components/toast.tsx from the React Native example.
// "From native modal" isn't here: the example has no native modal route yet.
import { useCallback, useRef, useState } from 'react'
import { TextInput, View, type TextInputRef } from 'nitro-ui-renderer'
import { Button, useToast, type ToastComponentProps } from 'heroui-nitro'
import { Icon } from '../components/icon'
import { AchievementToast } from '../components/toast/achievement-toast'
import { LoadingToast, useLoadingState } from '../components/toast/loading-toast'
import { ProgressToast, useProgressState } from '../components/toast/progress-toast'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

/** The RN example's 15 × 20.77 HeroUI logo. */
const LogoIcon = () => (
  <View className="mt-0.5">
    <Icon name="hero-logo" size={20} color="foreground" />
  </View>
)

const IconSlot = ({ name, size, color }: { name: Parameters<typeof Icon>[0]['name']; size: number; color: string }) => (
  <View className="mt-0.5">
    <Icon name={name} size={size} color={color} />
  </View>
)

// ------------------------------------------------------------------------------

const DefaultVariantsContent = () => {
  const { toast } = useToast()
  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'default',
            label: 'Join a team',
            description: 'Junior Garcia sent you an invitation to join HeroUI team!',
            icon: <LogoIcon />,
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        Default toast
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'accent',
            label: 'You have 2 credits left',
            description: 'Get a paid plan for more credits',
            icon: <IconSlot name="circle-info-fill" size={18} color="accent-soft-foreground" />,
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        Accent toast
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'success',
            label: 'Plan upgraded',
            description: 'You can continue using HeroUI Chat and more',
            icon: <IconSlot name="shield-check" size={20} color="success-soft-foreground" />,
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        Success toast
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'warning',
            label: 'No credits left',
            description: 'Upgrade to a paid plan to continue using HeroUI Chat',
            icon: <IconSlot name="shield-exclamation" size={20} color="warning-soft-foreground" />,
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        Warning toast
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'danger',
            label: 'Storage is full',
            description:
              "Remove files to release space. I'm adding more text as usual but it's okay I guess I just want to see how it looks with a lot of info",
            icon: (
              <View className="mt-[3px]">
                <Icon name="hard-drive" size={16} color="danger-soft-foreground" />
              </View>
            ),
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        Danger toast
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        Hide all toasts
      </Button>
    </View>
  )
}

// ------------------------------------------------------------------------------

const PlacementVariantsContent = () => {
  const [isTopToastVisible, setIsTopToastVisible] = useState(false)
  const [isBottomToastVisible, setIsBottomToastVisible] = useState(false)
  const { toast } = useToast()

  const showTopToast = () =>
    toast.show({
      variant: 'success',
      placement: 'top',
      label: 'Plan upgraded',
      description: 'You can continue using HeroUI Chat and more',
      icon: <IconSlot name="shield-check" size={20} color="success-soft-foreground" />,
      actionLabel: 'Close',
      onActionPress: ({ hide }) => hide(),
    })

  const showBottomToast = () =>
    toast.show({
      variant: 'warning',
      placement: 'bottom',
      label: 'No credits left',
      description: 'Upgrade to a paid plan to continue using HeroUI Chat',
      icon: <IconSlot name="shield-exclamation" size={20} color="warning-soft-foreground" />,
      actionLabel: 'Close',
      onActionPress: ({ hide }) => hide(),
    })

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() => {
          setIsTopToastVisible(true)
          if (isBottomToastVisible) {
            toast.hide('all')
            setIsBottomToastVisible(false)
            setTimeout(showTopToast, 300)
          } else {
            showTopToast()
          }
        }}
      >
        Top toast
      </Button>
      <Button
        variant="secondary"
        onPress={() => {
          setIsBottomToastVisible(true)
          if (isTopToastVisible) {
            toast.hide('all')
            setIsTopToastVisible(false)
            setTimeout(showBottomToast, 300)
          } else {
            showBottomToast()
          }
        }}
      >
        Bottom toast
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        Hide all toasts
      </Button>
    </View>
  )
}

// ------------------------------------------------------------------------------

const DifferentContentSizesContent = () => {
  const { toast } = useToast()
  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'default',
            label: 'New message',
            description: 'Sarah sent you a message',
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        Small toast
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'success',
            label: 'Payment successful',
            description:
              'Your subscription has been renewed. You will be charged $9.99/month. Thank you for your continued support.',
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        Medium toast
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'success',
            label: 'Backup completed',
            description:
              'All your files have been backed up to the cloud. You can now access them from any device. The backup includes 1,234 files totaling 2.5 GB. Next backup is scheduled for tomorrow at 3:00 AM.',
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        Large toast
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        Hide all toasts
      </Button>
    </View>
  )
}

// ------------------------------------------------------------------------------

const KeyboardAvoidingContent = () => {
  const [isFocused, setIsFocused] = useState(false)
  const { toast } = useToast()
  const inputRef = useRef<TextInputRef>(null)

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            id: 'keyboard-avoiding-toast',
            variant: 'default',
            placement: 'bottom',
            duration: 'persistent',
            label: 'Join a team',
            description: 'Junior Garcia sent you an invitation to join HeroUI team!',
            icon: <LogoIcon />,
            actionLabel: 'Close',
            onActionPress: ({ hide }) => hide(),
            onHide: () => inputRef.current?.blur(),
          })
        }
      >
        Show toast
      </Button>
      <Button
        onPress={() => {
          if (isFocused) inputRef.current?.blur()
          else inputRef.current?.focus()
        }}
        variant="secondary"
      >
        Toggle keyboard
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        Hide toast
      </Button>
      <TextInput
        ref={inputRef}
        // Hidden like the RN example's `opacity-0 pointer-events-none`: too small to tap, still focusable.
        style={{ opacity: 0 }}
        layout={{ width: 1, height: 1 }}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
    </View>
  )
}

// ------------------------------------------------------------------------------

const LOADING_TOAST_ID = 'loading-toast'
const PROGRESS_TOAST_ID = 'progress-toast'

const CustomToastsContent = () => {
  const { toast, isToastVisible } = useToast()
  const { setIsLoading } = useLoadingState()
  const { setProgress, resetProgress } = useProgressState()

  const renderLoadingToast = useCallback((props: ToastComponentProps) => <LoadingToast {...props} />, [])
  const renderProgressToast = useCallback((props: ToastComponentProps) => <ProgressToast {...props} />, [])
  const renderAchievementToast = useCallback((props: ToastComponentProps) => <AchievementToast {...props} />, [])

  /** Simulates loading data (an API call). */
  const loadData = () => new Promise<void>((resolve) => setTimeout(() => resolve(), 2000))

  /** Simulates an upload with progress updates. */
  const simulateUpload = async () => {
    resetProgress()
    for (let step = 0; step <= 100; step++) {
      await new Promise<void>((resolve) => setTimeout(() => resolve(), 30))
      setProgress(step)
    }
  }

  const handleShowLoadingToast = async () => {
    setIsLoading(true)
    toast.show({ id: LOADING_TOAST_ID, duration: 'persistent', component: renderLoadingToast })
    try {
      await loadData()
    } finally {
      setIsLoading(false)
    }
  }

  const handleShowProgressToast = async () => {
    resetProgress()
    toast.show({ id: PROGRESS_TOAST_ID, duration: 'persistent', component: renderProgressToast })
    await simulateUpload()
  }

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() => toast.show({ id: 'achievement-toast', duration: 'persistent', component: renderAchievementToast })}
        isDisabled={isToastVisible}
      >
        Achievement toast
      </Button>
      <Button variant="secondary" onPress={() => void handleShowLoadingToast()} isDisabled={isToastVisible}>
        Load data
      </Button>
      <Button variant="secondary" onPress={() => void handleShowProgressToast()} isDisabled={isToastVisible}>
        Start upload
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        Hide all toasts
      </Button>
    </View>
  )
}

// ------------------------------------------------------------------------------

const TOAST_VARIANTS: UsageVariant[] = [
  { value: 'default-variants', label: 'Default variants', Content: DefaultVariantsContent },
  { value: 'placement-variants', label: 'Placement variants', Content: PlacementVariantsContent },
  { value: 'different-content-sizes', label: 'Different content sizes', Content: DifferentContentSizesContent },
  { value: 'keyboard-avoiding', label: 'Keyboard avoiding', Content: KeyboardAvoidingContent },
  { value: 'custom-toasts', label: 'Custom toasts', Content: CustomToastsContent },
]

export function ToastScreen() {
  return <UsageVariantList data={TOAST_VARIANTS} />
}
