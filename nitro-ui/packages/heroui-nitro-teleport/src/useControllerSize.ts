import { useMemo, useSyncExternalStore } from 'react'
import type { ViewController } from 'nitro-ui-renderer/hybrids'

/** The size a view controller gives its content, followed as it changes. */
export function useControllerSize(controller: ViewController) {
  const store = useMemo(() => {
    let snapshot = { width: 0, height: 0 }
    return {
      getSnapshot: () => {
        const { width, height } = controller.view.getFrame()
        if (width !== snapshot.width || height !== snapshot.height) snapshot = { width, height }
        return snapshot
      },
      subscribe: (onChange: () => void) => controller.addOnSizeChangedListener(onChange).remove,
    }
  }, [controller])
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
