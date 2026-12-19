// Mirrors example/src/components/bottom-sheet/scrollable-with-detents.tsx from the React Native example.
import { useRef } from 'react'
import { ScrollView, ScrollViewContent, View, type ViewRef } from 'nitro-ui-renderer'
import { BottomSheet, Button, Card, Separator, Text, cn, type BottomSheetRef } from 'heroui-nitro'
import { useAppTheme } from '../../helpers/theme'
import { GlyphIcon } from '../glyph-icon'

// `time` and `price` hold pre-formatted sample values, like the React Native example.
const TAXI_OPTIONS = [
  { id: 'priority', name: 'Taxi Priority', icon: 'flash-outline', time: '1 min', capacity: '4', price: 'c. €12-19', highlight: false },
  { id: 'comfort', name: 'Taxi Comfort', icon: 'star-outline', time: '6 min', capacity: '4', price: 'c. €11-18', highlight: false },
  { id: 'green', name: 'Green Taxi', icon: 'leaf-outline', time: '6 min', capacity: '4', price: 'c. €11-17', highlight: false },
  {
    id: 'premium',
    name: 'Premium',
    icon: 'car-sport-outline',
    time: '10 min',
    capacity: '4',
    description: 'High end cars, top drivers',
    price: '€30.89',
    highlight: true,
  },
  { id: 'xl', name: 'Taxi XL', icon: 'car-outline', time: '2 min', capacity: '5-8', price: 'c. €12-19', highlight: false },
] as const

export const ScrollableWithDetentsContent = () => {
  const { isDark } = useAppTheme()
  const sheetRef = useRef<BottomSheetRef>(null)
  const scrollableRef = useRef<ViewRef>(null)

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Scrollable with detents
        </Button>
        <BottomSheet ref={sheetRef} detents={[0.4, 0.8]} scrollableRef={scrollableRef} layout={{ flex: 1 }}>
          <BottomSheet.Content className="flex-1 px-0">
            <BottomSheet.Header isSticky className="flex-row items-center justify-between pl-7 pb-3 gap-4">
              <BottomSheet.Title className="flex-1 text-xl font-bold" numberOfLines={1}>
                Select a way to travel
              </BottomSheet.Title>
              <BottomSheet.Close />
            </BottomSheet.Header>
            <BottomSheet.Body className="flex-1">
              <Separator />
              {/* NitroUI's ScrollView takes no ref: the sheet uses the first scroll view in this wrapper. */}
              <View ref={scrollableRef} className="flex-1">
              <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
                <ScrollViewContent>
                  {/* Uniwind styles NitroUI's ScrollView but not ScrollViewContent: the classes go on a View inside. */}
                  <View className="pb-4">
                    <View className="mb-4 px-3">
                      {TAXI_OPTIONS.map((option) => (
                        <Card
                          key={option.id}
                          className={cn(
                            'flex-row items-center mb-2 shadow-none',
                            !option.highlight ? 'bg-transparent' : isDark ? 'bg-green-900/40' : 'bg-green-50'
                          )}
                        >
                          <View
                            className={cn(
                              'size-12 items-center justify-center rounded-full mr-3',
                              option.icon === 'leaf-outline' && !option.highlight ? 'bg-green-500' : 'bg-black'
                            )}
                          >
                            <GlyphIcon family="ionicons" name={option.icon} size={24} color="#FFFFFF" />
                          </View>
                          <Card.Body className="flex-1">
                            <Card.Title className="text-base font-semibold">{option.name}</Card.Title>
                            <Card.Description className="text-sm">{`in ${option.time} • ${option.capacity}`}</Card.Description>
                            {'description' in option ? (
                              <Card.Description className="text-xs text-success mt-1">{option.description}</Card.Description>
                            ) : null}
                          </Card.Body>
                          <View className="flex-row items-center">
                            <Text className="text-base font-semibold text-foreground">{option.price}</Text>
                            {option.highlight ? (
                              <View className="ml-2">
                                <GlyphIcon family="ionicons" name="chevron-forward" size={20} color="muted" />
                              </View>
                            ) : null}
                          </View>
                        </Card>
                      ))}
                    </View>
                    <View className="px-3">
                      <View className="px-4 mb-6">
                        <BottomSheet.Title className="font-semibold mb-3">Trip Details</BottomSheet.Title>
                        <BottomSheet.Description className="text-sm mb-2">Estimated arrival time: 10 minutes</BottomSheet.Description>
                        <BottomSheet.Description className="text-sm mb-2">Distance: 4.2 km</BottomSheet.Description>
                        <BottomSheet.Description className="text-sm">
                          Your driver will arrive at the pickup location shortly. Please be ready when they arrive.
                        </BottomSheet.Description>
                      </View>
                    </View>
                  </View>
                </ScrollViewContent>
              </ScrollView>
              </View>
            </BottomSheet.Body>
            <BottomSheet.Footer isSticky className="px-4 pb-3">
              <Separator className="mb-3" />
              <Button variant="danger" onPress={() => sheetRef.current?.dismiss()}>
                Order Premium now
              </Button>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}
