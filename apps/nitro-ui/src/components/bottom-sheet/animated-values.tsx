// Mirrors example/src/components/bottom-sheet/animated-values.tsx from the React Native example.
import { useEffect, useRef } from 'react'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { BottomSheet, Button, useBottomSheetAnimation, type BottomSheetRef } from 'heroui-nitro'
import { GlyphIcon } from '../glyph-icon'

/** Three resting sizes, so dragging moves the sheet between them. */
const DETENTS = [0.5, 0.7, 0.9]

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/**
 * Reads the live sheet values. `useBottomSheetAnimation` only works inside `BottomSheet`, so this
 * lives in the sheet content. Each listener runs in the frame the sheet moves and sets native
 * view properties directly, like a Reanimated animated style.
 */
const SheetValues = () => {
  const { progress, animatedIndex, animatedDetent } = useBottomSheetAnimation()
  const iconRef = useRef<ViewRef>(null)
  const trackRef = useRef<ViewRef>(null)
  const barRef = useRef<ViewRef>(null)
  const arrowRef = useRef<ViewRef>(null)

  useEffect(() => {
    /** Grows in as the sheet presents and shrinks away as it is dragged out. */
    const icon = (value: number) => {
      const scale = 0.4 + 0.6 * value
      iconRef.current?.setScale(scale, scale, 1)
      if (iconRef.current) iconRef.current.opacity = value
    }
    /** Fills with the sheet's height as a fraction of the screen. */
    const bar = (value: number) => {
      const width = trackRef.current?.getFrame().width ?? 0
      barRef.current?.setTranslation(-(1 - clamp(value, 0, 1)) * width, 0, 0)
    }
    /** Rotates a quarter turn per detent, following the drag in between. */
    const arrow = (value: number) => {
      arrowRef.current?.setRotation(clamp(value / (DETENTS.length - 1), 0, 1) * 180)
    }
    icon(progress.get())
    bar(animatedDetent.get())
    arrow(animatedIndex.get())
    const subscriptions = [progress.addListener(icon), animatedDetent.addListener(bar), animatedIndex.addListener(arrow)]
    return () => subscriptions.forEach((remove) => remove())
  }, [progress, animatedIndex, animatedDetent])

  return (
    <BottomSheet.Body className="gap-6">
      <View ref={iconRef} className="size-16 self-center items-center justify-center rounded-full bg-accent/10">
        <GlyphIcon family="ionicons" name="pulse" size={32} color="accent" />
      </View>
      <View className="gap-2">
        <BottomSheet.Description>Sheet height</BottomSheet.Description>
        <View ref={trackRef} className="h-2 rounded-full bg-default overflow-hidden">
          <View ref={barRef} className="h-full w-full rounded-full bg-accent" />
        </View>
      </View>
      <View className="flex-row items-center gap-3">
        <View ref={arrowRef}>
          <GlyphIcon family="ionicons" name="arrow-forward" size={24} />
        </View>
        <BottomSheet.Description className="flex-1">
          Points right at the first detent and turns as you drag up.
        </BottomSheet.Description>
      </View>
    </BottomSheet.Body>
  )
}

/**
 * Drives views from the sheet's live position: `progress` while it presents and dismisses,
 * `animatedDetent` for its height, and `animatedIndex` between detents.
 */
export const AnimatedValuesContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Animated with the sheet
        </Button>
        <BottomSheet ref={sheetRef} detents={DETENTS}>
          <BottomSheet.Content>
            <BottomSheet.Header className="mb-6 gap-2">
              <BottomSheet.Title>Live sheet values</BottomSheet.Title>
              <BottomSheet.Description>Drag the sheet between its three sizes.</BottomSheet.Description>
            </BottomSheet.Header>
            <SheetValues />
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}
