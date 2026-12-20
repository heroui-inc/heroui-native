// Mirrors example/src/app/(home)/components/text-area.tsx from the React Native example.
// RN's maxFontSizeMultiplier={1.4} caps are dropped: NitroUI's Text and TextInput have no font scale cap.
import { View } from 'nitro-ui-renderer'
import { Description, FieldError, Label, TextArea, TextField } from 'heroui-nitro'
import { KeyboardAvoidingContainer } from '../components/keyboard-avoiding-container'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

const BasicTextAreaContent = () => (
  <View className="flex-1 justify-center px-5">
    <KeyboardAvoidingContainer>
      <TextArea placeholder="Enter your message" />
    </KeyboardAvoidingContainer>
  </View>
)

const TextAreaWithLabelAndDescriptionContent = () => (
  <View className="flex-1 justify-center px-5">
    <KeyboardAvoidingContainer>
      <TextField>
        <Label>Message</Label>
        <TextArea placeholder="Enter your message here..." />
        <Description>Please provide as much detail as possible.</Description>
      </TextField>
    </KeyboardAvoidingContainer>
  </View>
)

const TextAreaVariantsContent = () => (
  <View className="flex-1 justify-center px-5 gap-8">
    <KeyboardAvoidingContainer>
      <View className="gap-8">
        <TextField>
          <Label>
            <Label.Text>Primary Variant</Label.Text>
          </Label>
          <TextArea placeholder="Primary style text area" variant="primary" />
          <Description>Default variant with primary styling</Description>
        </TextField>

        <TextField>
          <Label>
            <Label.Text>Secondary Variant</Label.Text>
          </Label>
          <TextArea placeholder="Secondary style text area" variant="secondary" />
          <Description>Secondary variant for surfaces</Description>
        </TextField>
      </View>
    </KeyboardAvoidingContainer>
  </View>
)

const TextAreaStatesContent = () => (
  <View className="flex-1 justify-center px-5 gap-8">
    <KeyboardAvoidingContainer>
      <View className="gap-8">
        <TextField isDisabled>
          <Label>
            <Label.Text>Disabled State</Label.Text>
          </Label>
          {/* RN sets a fixed `value`; NitroUI's input owns its text, so it starts from `defaultValue`. */}
          <TextArea placeholder="Cannot edit" defaultValue="Read only value" />
          <Description>Text area is disabled and cannot be edited</Description>
        </TextField>

        <TextField isInvalid>
          <Label>
            <Label.Text>Invalid State</Label.Text>
          </Label>
          <TextArea placeholder="Enter your message" />
          <FieldError>Please enter a valid message</FieldError>
        </TextField>
      </View>
    </KeyboardAvoidingContainer>
  </View>
)

const TEXT_AREA_VARIANTS: UsageVariant[] = [
  { value: 'basic-text-area', label: 'Basic TextArea', Content: BasicTextAreaContent },
  { value: 'text-area-with-label-description', label: 'With Label & Description', Content: TextAreaWithLabelAndDescriptionContent },
  { value: 'text-area-variants', label: 'Variants', Content: TextAreaVariantsContent },
  { value: 'text-area-states', label: 'States', Content: TextAreaStatesContent },
]

export function TextAreaScreen() {
  return <UsageVariantList data={TEXT_AREA_VARIANTS} />
}
