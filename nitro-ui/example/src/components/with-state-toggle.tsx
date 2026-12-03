// Mirrors example/src/components/with-state-toggle.tsx from the React Native example.
import type { ReactNode } from 'react'
import { View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { ControlField, Description, Label, Separator } from 'heroui-nitro'

export interface WithStateToggleProps {
  /** Main content to render */
  children: ReactNode
  /** Whether the toggle is selected */
  isSelected: boolean
  /** Callback when selection state changes */
  onSelectedChange: (isSelected: boolean) => void
  /** Label text for the toggle */
  label: string
  /** Description text displayed below the label */
  description?: string
}

/** Wraps content with a toggle at the bottom, like the React Native example's. */
export function WithStateToggle({ children, isSelected, onSelectedChange, label, description }: WithStateToggleProps) {
  const insets = useSafeAreaInsets()
  return (
    <View
      className="flex-1 justify-between px-5"
      layout={{ paddingTop: 20, paddingBottom: insets.bottom + (Platform.OS === 'ios' ? 110 : 150) }}
    >
      {children}
      <View>
        <ControlField isSelected={isSelected} onSelectedChange={onSelectedChange} className="pr-2">
          <View className="flex-1">
            <Label>{label}</Label>
            {description ? <Description>{description}</Description> : null}
          </View>
          <ControlField.Indicator />
        </ControlField>
        <Separator className="mt-6" />
      </View>
    </View>
  )
}
