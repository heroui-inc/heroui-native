// Mirrors example/src/components/toast/loading-toast.tsx from the React Native example.
import { useEffect } from 'react'
import { View } from 'nitro-ui-renderer'
import { Spinner, Toast, cn, type ToastComponentProps } from 'heroui-nitro'
import { Icon } from '../icon'
import { useSharedState } from './use-shared-state'

const LOADING_STATE_KEY = 'loading-toast-state'

export const useLoadingState = () => {
  const { state: isLoading, setState: setIsLoading } = useSharedState<boolean>(LOADING_STATE_KEY, false)
  return { isLoading, setIsLoading }
}

export const LoadingToast = (props: ToastComponentProps) => {
  const { id, hide } = props
  const { isLoading } = useLoadingState()

  useEffect(() => {
    if (isLoading) return undefined
    const timeout = setTimeout(() => hide(id), 750)
    return () => clearTimeout(timeout)
  }, [isLoading, hide, id])

  return (
    <Toast
      className={cn('mx-auto flex-row gap-3 rounded-full p-2', isLoading ? 'w-[130px]' : 'w-[200px]')}
      isSwipeable={false}
      {...props}
    >
      <View className="flex-1 flex-row items-center gap-2">
        <View className={cn('size-7 items-center justify-center rounded-full', isLoading ? 'bg-muted/10' : 'bg-success/10')}>
          {isLoading ? <Spinner size="sm" /> : <Icon name="check" size={18} color="success" />}
        </View>
        <Toast.Title className={cn('text-sm', isLoading ? 'text-muted/75' : 'text-success')}>
          {isLoading ? 'Loading...' : 'Loaded successfully'}
        </Toast.Title>
      </View>
    </Toast>
  )
}
