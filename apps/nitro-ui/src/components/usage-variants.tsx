// NitroUI counterpart of the React Native example's component presentation
// (example/src/components/component-presentation): full-screen variant pages that
// snap, a pagination rail driven by the scroll offset, and a list button that opens
// a variant picker.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType } from 'react'
import {
  List,
  ListDataSource,
  ScrollView,
  ScrollViewContent,
  View,
  useRootContext,
  useSafeAreaInsets,
  type ListRenderers,
  type ScrollEvent,
  type ViewRef,
} from 'nitro-ui-renderer'
import type { View as NativeView } from 'nitro-ui-renderer/hybrids'
import { Platform } from 'nitro-ui-core'
import { BlurView, Portal, Text, usePortalBackHandler, usePress } from 'heroui-nitro'
import { useAppTheme } from '../helpers/theme'
import { easeOut, useTiming } from '../helpers/timing'
import { Icon } from './icon'

export type UsageVariant = {
  value: string
  label: string
  /** A component, not an element: List items are immutable payloads rendered inside recycled cells. */
  Content: ComponentType
}

type VariantTypes = { variant: UsageVariant }

/** The screen's size (RN: useWindowDimensions), observed from its view controller. */
function useScreenSize() {
  const controller = useRootContext()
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

/**
 * The height of the view a page fills, or 0 until it is measured. RN pages are the window
 * height because the list sits under a transparent header on both platforms. NitroUI's
 * Android toolbar is opaque and the list starts below it, so pages take the list's own
 * height, read from its native frame. There is no fallback height: a new height means a
 * new data source, and List remounts for one, so a guess would bind the first page twice.
 */
function useViewHeight() {
  const controller = useRootContext()
  const [view, setView] = useState<NativeView | null>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    if (view === null) return
    let frame = 0
    const measure = () => {
      const next = view.getFrame().height
      if (next > 0) setHeight(next)
      // The first Yoga layout can land after this commit; check again on the next frame.
      else frame = requestAnimationFrame(measure)
    }
    measure()
    const subscription = controller.addOnSizeChangedListener(() => {
      frame = requestAnimationFrame(measure)
    })
    return () => {
      cancelAnimationFrame(frame)
      subscription.remove()
    }
  }, [view, controller])
  return { ref: setView, height }
}

/** Holds the scroll position in pages, so only the rail re-renders while the list scrolls. */
function createProgressStore() {
  let progress = 0
  const listeners = new Set<() => void>()
  return {
    get: () => progress,
    set: (next: number) => {
      if (next === progress) return
      progress = next
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

type ProgressStore = ReturnType<typeof createProgressStore>

/** Reanimated's `interpolate` with `Extrapolation.CLAMP`. */
function interpolate(value: number, input: number[], output: number[]): number {
  if (value <= input[0]!) return output[0]!
  for (let i = 1; i < input.length; i++) {
    if (value <= input[i]!) {
      const t = (value - input[i - 1]!) / (input[i]! - input[i - 1]!)
      return output[i - 1]! + t * (output[i]! - output[i - 1]!)
    }
  }
  return output[output.length - 1]!
}

// ------------------------------------------------------------------------------

/** RN's PaginationIndicator: same inputs and outputs, driven by `onScroll` instead of a shared value. */
function PaginationIndicator({ index, label, progress }: { index: number; label: string; progress: number }) {
  const around = [index - 2, index - 1, index, index + 1, index + 2]
  const scale = interpolate(progress, around, [1, 1.4, 2, 1.4, 1])
  const barOpacity = interpolate(progress, around, [0.2, 0.5, 1, 0.5, 0.2])
  const labelOpacity = interpolate(progress, [index - 0.5, index, index + 0.5], [0, 1, 0])
  return (
    <View className="flex-row items-center">
      <View className="h-0.5 bg-foreground" layout={{ width: 12 * scale }} style={{ opacity: barOpacity }} />
      {labelOpacity > 0 && (
        // RN lets the label overflow the 2pt row; here it gets its own box centred on the bar.
        <View
          className="absolute right-0 justify-center"
          layout={{ left: 32 + scale, top: -13, height: 28 }}
          style={{ opacity: labelOpacity }}
        >
          <Text className="text-foreground text-lg font-normal" numberOfLines={1}>
            {label}
          </Text>
        </View>
      )}
    </View>
  )
}

function PaginationRail({ labels, store }: { labels: string[]; store: ProgressStore }) {
  const insets = useSafeAreaInsets()
  const progress = useSyncExternalStore(store.subscribe, store.get)
  return (
    <View className="absolute left-6 right-22" layout={{ bottom: insets.bottom + 34 }}>
      <View className="gap-1">
        {labels.map((label, index) => (
          <PaginationIndicator key={label} index={index} label={label} progress={progress} />
        ))}
      </View>
    </View>
  )
}

const renderers: ListRenderers<VariantTypes> = {
  variant: ({ item }) => {
    const { Content } = item.data
    return (
      <View className="flex-1 justify-center">
        <Content />
      </View>
    )
  },
}

// ------------------------------------------------------------------------------

/** The picker's close: the button and list animations (250ms) run out before it unmounts. */
const PICKER_CLOSE_DURATION = 250

// Initial styles live outside the component so re-renders don't reapply them over the animation.
const closedButtonStyle = { scale: 0 }
const hiddenStyle = { opacity: 0 }

/**
 * RN's TriggerButton and CloseButton (usage-variants-select): two accent circles in the same spot.
 * Opening fades the trigger out (200ms) while the close button scales in from 0 and its list
 * icon spins a turn and fades as the close icon spins the other way and fades in (250ms).
 * Both use `Easing.out(Easing.ease)`, driven per frame like the Reanimated worklets.
 */
function PickerButton({ isOpen, onPress }: { isOpen: boolean; onPress: () => void }) {
  const insets = useSafeAreaInsets()
  const gestureRecognizers = usePress({ onPress, scale: 0.95 })
  const trigger = useRef<ViewRef>(null)
  const close = useRef<ViewRef>(null)
  const listIcon = useRef<ViewRef>(null)
  const closeIcon = useRef<ViewRef>(null)
  const target = isOpen ? 1 : 0

  useTiming(target, { duration: 200, easing: easeOut }, (value) => {
    if (trigger.current) trigger.current.opacity = 1 - value
  })
  useTiming(target, { duration: 250, easing: easeOut }, (value) => {
    close.current?.setScale(value, value, 1)
    if (listIcon.current) {
      listIcon.current.opacity = 1 - value
      listIcon.current.setRotation(360 * value)
    }
    if (closeIcon.current) {
      closeIcon.current.opacity = value
      closeIcon.current.setRotation(-360 * value)
    }
  })

  return (
    <View
      className="absolute right-6 size-14"
      layout={{ bottom: insets.bottom + 24 }}
      gestureRecognizers={gestureRecognizers}
    >
      <View ref={trigger} className="absolute inset-0 items-center justify-center rounded-full bg-accent">
        <Icon name="list-ul" size={20} color="accent-foreground" />
      </View>
      <View
        ref={close}
        className="absolute inset-0 items-center justify-center rounded-full bg-accent"
        style={closedButtonStyle}
      >
        <View ref={listIcon} className="absolute">
          <Icon name="list-ul" size={20} color="accent-foreground" />
        </View>
        <View ref={closeIcon} className="absolute" style={hiddenStyle}>
          <Icon name="x-mark" size={24} color="accent-foreground" />
        </View>
      </View>
    </View>
  )
}

function PickerItem({ label, isSelected, onPress }: { label: string; isSelected: boolean; onPress: () => void }) {
  const gestureRecognizers = usePress({ onPress, scale: 0.98 })
  return (
    <View
      // RN uses ps-4 pe-3; logical (start/end) padding is not applied on NitroUI yet.
      className={`flex-row items-center pl-4 pr-3 py-3 gap-3 rounded-2xl self-start ${isSelected ? 'bg-surface' : ''}`}
      style={{ cornerCurve: 'continuous' }}
      gestureRecognizers={gestureRecognizers}
    >
      <Text className="text-lg text-foreground font-medium" numberOfLines={1}>
        {label}
      </Text>
      {isSelected && <Icon name="check" size={16} color="accent" />}
    </View>
  )
}

/**
 * RN's BlurBackdrop on iOS (a blur fading in over 200ms; tapping it closes) and its
 * `Select.Overlay className="bg-background"` on Android.
 */
function PickerBackdrop({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { isDark } = useAppTheme()
  const backdrop = useRef<ViewRef>(null)
  const gestureRecognizers = usePress({ onPress: onClose, scale: false })
  useTiming(isOpen ? 1 : 0, { duration: 200, easing: easeOut }, (value) => {
    if (backdrop.current) backdrop.current.opacity = value
  })
  return (
    <View
      ref={backdrop}
      className={Platform.OS === 'ios' ? 'absolute inset-0' : 'absolute inset-0 bg-background'}
      style={hiddenStyle}
      gestureRecognizers={gestureRecognizers}
    >
      {Platform.OS === 'ios' && (
        <BlurView
          blurStyle={isDark ? 'dark' : 'light'}
          intensity={isDark ? 0.75 : 0.5}
          layout={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
      )}
    </View>
  )
}

/**
 * RN's UsageVariantsSelect: a `Select` dialog in a portal over everything (the header too), with
 * the backdrop, a scrolling list of variants that slides up as it opens, and the close button in
 * the trigger's place.
 */
function VariantPicker({
  data,
  selected,
  isOpen,
  onSelect,
  onClose,
}: {
  data: UsageVariant[]
  selected: string
  isOpen: boolean
  onSelect: (value: string) => void
  onClose: () => void
}) {
  const insets = useSafeAreaInsets()
  const { height } = useScreenSize()
  const closeRecognizers = usePress({ onPress: onClose, scale: false })
  const list = useRef<ViewRef>(null)
  // Mounted closed, then opened, so the open animations run from their start.
  const [isShown, setShown] = useState(false)
  useEffect(() => setShown(isOpen), [isOpen])
  // Android's back button closes the picker, like RN's Select dialog.
  usePortalBackHandler(() => {
    if (!isOpen) return false
    onClose()
    return true
  })

  // RN: SlideInDown from 100pt (a stiff spring), here a 250ms ease-out with a fade.
  useTiming(isShown ? 1 : 0, { duration: 250, easing: easeOut }, (value) => {
    if (!list.current) return
    list.current.opacity = value
    list.current.setTranslation(0, 100 * (1 - value), 0)
  })

  return (
    <Portal hostName="root" name="usage-variants-picker">
      <PickerBackdrop isOpen={isShown} onClose={onClose} />
      <View ref={list} className="absolute inset-0" style={hiddenStyle}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          layout={{ flex: 1 }}
        >
          <ScrollViewContent layout={{ paddingBottom: insets.bottom + 80 }}>
            <View layout={{ height: insets.top + height * 0.25 }} gestureRecognizers={closeRecognizers} />
            <View className="gap-2 px-4">
              {data.map((variant) => (
                <PickerItem
                  key={variant.value}
                  label={variant.label}
                  isSelected={variant.value === selected}
                  onPress={() => onSelect(variant.value)}
                />
              ))}
            </View>
          </ScrollViewContent>
        </ScrollView>
      </View>
      <PickerButton isOpen={isShown} onPress={onClose} />
    </Portal>
  )
}

// ------------------------------------------------------------------------------

/**
 * Counterpart of RN's `UsageVariantFlatList` on NitroUI's recycling `List`
 * (UICollectionView on iOS, RecyclerView on Android), with the `pagingEnabled`
 * prop added by packages/nitro-ui/patches/nitro-ui-renderer@0.7.0.patch.
 */
export function UsageVariantList({ data }: { data: UsageVariant[] }) {
  const { ref, height } = useViewHeight()
  const [store] = useState(createProgressStore)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPickerOpen, setPickerOpen] = useState(false)
  // The picker stays mounted while it animates closed, then leaves the root portal.
  const [isPickerMounted, setPickerMounted] = useState(false)
  useEffect(() => {
    if (isPickerOpen) {
      setPickerMounted(true)
      return undefined
    }
    const timeout = setTimeout(() => setPickerMounted(false), PICKER_CLOSE_DURATION)
    return () => clearTimeout(timeout)
  }, [isPickerOpen])
  const [anchor, setAnchor] = useState<{ key: string; alignment: number }>()

  const dataSource = useMemo(() => {
    const source = new ListDataSource<VariantTypes>()
    if (height > 0) {
      source.replaceData(data.map((variant) => ({ key: variant.value, type: 'variant', data: variant, height })))
    }
    return source
  }, [data, height])

  const onScroll = useCallback(
    (event: ScrollEvent) => {
      if (height <= 0) return
      const progress = event.contentOffset.y / height
      store.set(progress)
      // RN updates the selected variant from onViewableItemsChanged (50% visible).
      setCurrentIndex(Math.min(data.length - 1, Math.max(0, Math.round(progress))))
    },
    [store, height, data.length],
  )

  const selectVariant = (key: string) => {
    setPickerOpen(false)
    // anchorItem re-anchors when its key or alignment changes. Nudging the alignment lets
    // the same variant be picked again after the user has scrolled away from it.
    setAnchor((previous) => ({ key, alignment: previous?.alignment === 0 ? Number.EPSILON : 0 }))
  }

  return (
    <View ref={ref} className="flex-1 bg-background">
      <List
        dataSource={dataSource}
        renderers={renderers}
        pagingEnabled
        onScroll={onScroll}
        anchorItem={anchor === undefined ? undefined : { type: 'variant', ...anchor }}
        showsVerticalScrollIndicator={false}
        layout={{ flex: 1 }}
      />
      <PaginationRail labels={data.map((variant) => variant.label)} store={store} />
      {data.length > 1 && <PickerButton isOpen={isPickerOpen} onPress={() => setPickerOpen(true)} />}
      {isPickerMounted && (
        <VariantPicker
          data={data}
          selected={data[currentIndex]?.value ?? ''}
          isOpen={isPickerOpen}
          onSelect={selectVariant}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </View>
  )
}
