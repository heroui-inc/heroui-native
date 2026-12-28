// Mirrors example/src/components/toast/achievement-toast.tsx from the React Native example.
// The RN example draws Ionicons' flame and star; here the flame is the emoji and the star the
// bundled star icon.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { AnimationCurve, View, type Animator, type ViewRef } from 'nitro-ui-renderer'
import { Text, Toast, type ToastComponentProps } from 'heroui-nitro'
import { useCSSVariable } from 'uniwind'
import { Icon } from '../icon'

/**
 * A confetti dot that rises, turns and fades in, then back, forever (like the RN example's
 * `withRepeat(withSequence(...))`), one native animation per half.
 */
const Confetti = ({ className, duration, rise, turn }: { className: string; duration: number; rise: number; turn: number }) => {
  const ref = useRef<ViewRef>(null)
  useLayoutEffect(() => {
    const view = ref.current
    if (!view) return
    view.opacity = 0
    let isRunning = true
    let current: Animator | undefined
    const half = (toPeak: boolean) => {
      current = view.animate(duration / 1000, AnimationCurve.EaseInOut, () => {
        view.opacity = toPeak ? 1 : 0
        view.setTranslation(0, toPeak ? -rise : 0, 0)
        view.setRotation(toPeak ? turn : 0)
      })
      current.addCompletion((finished) => {
        if (finished && isRunning) half(!toPeak)
      })
      current.startAnimation()
    }
    half(true)
    return () => {
      isRunning = false
      current?.stopAnimation(true)
    }
  }, [duration, rise, turn])
  return <View ref={ref} className={className} />
}

export const AchievementToast = (props: ToastComponentProps) => {
  const { id, hide } = props
  const warning = useCSSVariable('--color-warning')

  useEffect(() => {
    const timeout = setTimeout(() => hide(id), 5000)
    return () => clearTimeout(timeout)
  }, [hide, id])

  return (
    <Toast className="bg-[#F5F1E8] p-3 border-2 border-orange-200" {...props}>
      <View className="flex-row items-center gap-4">
        <Confetti className="absolute right-8 top-2 size-2 rounded-full bg-orange-600/60" duration={800} rise={10} turn={45} />
        <Confetti className="absolute right-12 top-4 size-1.5 rounded-full bg-orange-700/50" duration={1000} rise={8} turn={-30} />
        <Confetti className="absolute right-6 bottom-3 size-2 rounded-full bg-orange-500/40" duration={1200} rise={12} turn={60} />
        <Confetti className="absolute right-10 bottom-2 size-1 rounded-full bg-orange-600/50" duration={900} rise={6} turn={-45} />
        <View>
          <Text className="text-[40px] leading-[48px]">🔥</Text>
          <View className="absolute -right-1 -top-1 size-6 items-center justify-center rounded-full bg-yellow-400">
            <Icon name="star-fill" size={14} color="warning" />
          </View>
        </View>
        <View className="flex-1 flex-col gap-1">
          <Toast.Title className="text-xs font-medium text-[#2D3748]">New achievement!</Toast.Title>
          <Toast.Title className="text-base font-bold text-[#2D3748]">You're on a 1-day study streak</Toast.Title>
        </View>
        <Toast.Close className="absolute right-0 top-0" iconProps={{ color: typeof warning === 'string' ? warning : undefined }} />
      </View>
    </Toast>
  )
}
