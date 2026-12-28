// Mirrors example/src/components/toast/use-shared-state.ts: state shared between the screen that
// starts a task and the toast that shows it (toasts render in their own React roots).
import { useCallback, useSyncExternalStore } from 'react'

const values = new Map<string, unknown>()
const listeners = new Map<string, Set<() => void>>()

function emit(key: string) {
  listeners.get(key)?.forEach((listener) => listener())
}

export function useSharedState<T>(key: string, initialValue: T) {
  const subscribe = useCallback(
    (listener: () => void) => {
      let set = listeners.get(key)
      if (!set) listeners.set(key, (set = new Set()))
      set.add(listener)
      return () => {
        set.delete(listener)
      }
    },
    [key]
  )
  const state = useSyncExternalStore(subscribe, () => (values.has(key) ? (values.get(key) as T) : initialValue))
  const setState = useCallback(
    (value: T | ((previous: T) => T)) => {
      const previous = (values.has(key) ? values.get(key) : initialValue) as T
      values.set(key, typeof value === 'function' ? (value as (previous: T) => T)(previous) : value)
      emit(key)
    },
    [key, initialValue]
  )
  const resetState = useCallback(() => {
    values.set(key, initialValue)
    emit(key)
  }, [key, initialValue])
  return { state, setState, resetState }
}
