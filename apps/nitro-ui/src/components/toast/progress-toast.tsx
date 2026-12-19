// Mirrors example/src/components/toast/progress-toast.tsx from the React Native example.
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer'
import { Toast, type ToastComponentProps } from 'heroui-nitro'
import { useSharedState } from './use-shared-state'

const PROGRESS_STATE_KEY = 'progress-toast-state'

export const useProgressState = (initialProgress = 0) => {
  const { state: progress, setState, resetState } = useSharedState<number>(PROGRESS_STATE_KEY, initialProgress)
  const setProgress = useCallback((next: number) => setState(Math.max(0, Math.min(100, next))), [setState])
  return { progress, setProgress, resetProgress: resetState }
}

export const ProgressToast = (props: ToastComponentProps) => {
  const { id, hide } = props
  const { progress } = useProgressState()
  const barRef = useRef<ViewRef>(null)
  const trackRef = useRef<ViewRef>(null)
  const hasPlacedBar = useRef(false)

  // The bar grows over 300 ms toward the progress (a horizontal scale from its leading edge). The
  // first time it's placed at once: the bar is laid out full width, which would shrink into view.
  useLayoutEffect(() => {
    const bar = barRef.current
    const track = trackRef.current
    if (!bar || !track) return
    const width = track.getFrame().width
    const scale = Math.max(progress / 100, 0.0001)
    const place = () => {
      bar.setTranslation((-width * (1 - scale)) / 2, 0, 0)
      bar.setScale(scale, 1, 1)
    }
    if (!hasPlacedBar.current) {
      hasPlacedBar.current = true
      place()
      return
    }
    bar.animate(0.3, AnimationCurve.EaseOut, place).startAnimation()
  }, [progress])

  useEffect(() => {
    if (progress < 100) return undefined
    const timeout = setTimeout(() => hide(id), 500)
    return () => clearTimeout(timeout)
  }, [progress, hide, id])

  return (
    <Toast isSwipeable={false} {...props}>
      <View className="flex-col gap-2 px-4 py-3">
        <Toast.Title className="text-sm mb-2">
          {progress < 100 ? `Uploading... ${Math.round(progress)}%` : 'Upload complete!'}
        </Toast.Title>
        <View ref={trackRef} className="h-1 w-full overflow-hidden rounded-full bg-muted/20">
          <View ref={barRef} className="h-full w-full bg-accent rounded-full" />
        </View>
      </View>
    </Toast>
  )
}
