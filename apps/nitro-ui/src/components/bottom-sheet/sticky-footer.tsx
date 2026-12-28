// Mirrors example/src/components/bottom-sheet/sticky-footer.tsx from the React Native example.
import { useRef } from 'react'
import { ScrollView, ScrollViewContent, View, type ViewRef } from 'nitro-ui-renderer'
import { BottomSheet, Button, Separator, type BottomSheetRef } from 'heroui-nitro'

const SECTIONS = [
  {
    title: '1. Using the service',
    body: 'You may use the service only in compliance with these terms and all applicable laws. You are responsible for any activity that happens under your account.',
  },
  {
    title: '2. Your content',
    body: 'You keep ownership of the content you upload. You grant us a license to host and display it so the service can work as intended.',
  },
  {
    title: '3. Privacy',
    body: 'We collect the information needed to run the service and improve it. Read the Privacy Policy to learn what we collect and how we use it.',
  },
  {
    title: '4. Payments',
    body: 'Paid plans renew automatically until you cancel. Fees are charged at the start of each billing period and are not refundable except where required by law.',
  },
  {
    title: '5. Termination',
    body: 'You can stop using the service at any time. We may suspend or end access if these terms are broken or if required to protect other users.',
  },
  {
    title: '6. Changes',
    body: 'We may update these terms from time to time. When we do, we will let you know in the app before the changes take effect.',
  },
]

/**
 * Long terms text between a sticky header and a sticky footer. The header and the actions stay
 * in place while the body scrolls; `scrollableRef` hands the scroll view to the sheet, so
 * dragging it expands the sheet first.
 */
export const StickyFooterContent = () => {
  const sheetRef = useRef<BottomSheetRef>(null)
  const scrollableRef = useRef<ViewRef>(null)

  return (
    <View className="flex-1">
      <View className="flex-1 items-center justify-center">
        <Button variant="secondary" onPress={() => sheetRef.current?.present()}>
          Sticky header and footer
        </Button>
        <BottomSheet ref={sheetRef} detents={[0.6, 1]} scrollableRef={scrollableRef} layout={{ flex: 1 }}>
          <BottomSheet.Content className="flex-1 px-0">
            <BottomSheet.Header isSticky className="flex-row items-start justify-between pb-4 gap-4">
              <View className="flex-1 gap-1">
                <BottomSheet.Title>Terms of Service</BottomSheet.Title>
                <BottomSheet.Description>Please review before you continue.</BottomSheet.Description>
              </View>
              <BottomSheet.Close />
            </BottomSheet.Header>
            <BottomSheet.Body className="flex-1">
              <Separator />
              {/* NitroUI's ScrollView takes no ref: the sheet uses the first scroll view in this wrapper. */}
              <View ref={scrollableRef} className="flex-1">
              <ScrollView className="flex-1">
                <ScrollViewContent>
                  {/* Uniwind styles NitroUI's ScrollView but not ScrollViewContent: the classes go on a View inside. */}
                  <View className="px-5 py-4 gap-5">
                    {SECTIONS.map((section) => (
                      <View key={section.title} className="gap-1.5">
                        <BottomSheet.Title className="text-base">{section.title}</BottomSheet.Title>
                        <BottomSheet.Description>{section.body}</BottomSheet.Description>
                      </View>
                    ))}
                  </View>
                </ScrollViewContent>
              </ScrollView>
              </View>
            </BottomSheet.Body>
            <BottomSheet.Footer isSticky className="gap-3">
              <Separator className="-mx-5 mb-2" />
              <Button onPress={() => sheetRef.current?.dismiss()}>Accept</Button>
              <Button variant="tertiary" onPress={() => sheetRef.current?.dismiss()}>
                Decline
              </Button>
            </BottomSheet.Footer>
          </BottomSheet.Content>
        </BottomSheet>
      </View>
    </View>
  )
}
