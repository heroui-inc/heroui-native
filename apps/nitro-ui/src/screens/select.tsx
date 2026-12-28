// Mirrors example/src/app/(home)/components/select.tsx from the React Native example.
// The bottom-sheet presentation is not ported, and the dialog has no search field.
import {
  Button,
  Label,
  Select,
  Separator,
  Text,
  type PopoverAlign,
  type PopoverPlacement,
  type SelectOption,
} from 'heroui-nitro'
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer'
import { Fragment, useState } from 'react'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'

type Option = { value: string; label: string }
type Country = Option & { flag: string; code: string }

const US_STATES: Option[] = [
  { value: 'CA', label: 'California' },
  { value: 'NY', label: 'New York' },
  { value: 'TX', label: 'Texas' },
  { value: 'FL', label: 'Florida' },
  { value: 'IL', label: 'Illinois' },
  { value: 'PA', label: 'Pennsylvania' },
  { value: 'OH', label: 'Ohio' },
  { value: 'GA', label: 'Georgia' },
  { value: 'NC', label: 'North Carolina' },
]

const COUNTRIES: Country[] = [
  { value: 'US', label: 'United States', flag: '🇺🇸', code: '+1' },
  { value: 'GB', label: 'United Kingdom', flag: '🇬🇧', code: '+44' },
  { value: 'CA', label: 'Canada', flag: '🇨🇦', code: '+1' },
  { value: 'AU', label: 'Australia', flag: '🇦🇺', code: '+61' },
  { value: 'DE', label: 'Germany', flag: '🇩🇪', code: '+49' },
  { value: 'FR', label: 'France', flag: '🇫🇷', code: '+33' },
  { value: 'JP', label: 'Japan', flag: '🇯🇵', code: '+81' },
  { value: 'CN', label: 'China', flag: '🇨🇳', code: '+86' },
  { value: 'IN', label: 'India', flag: '🇮🇳', code: '+91' },
  { value: 'BR', label: 'Brazil', flag: '🇧🇷', code: '+55' },
]

/** The RN example's SelectButtonTrigger: a field trigger with the first four states. */
const FieldSelect = ({ selectionMode = 'single' }: { selectionMode?: 'single' | 'multiple' }) => {
  const [value, setValue] = useState<SelectOption>()
  const [values, setValues] = useState<SelectOption[]>([])
  const states = US_STATES.slice(0, 4)
  const content = (
    <>
      <Select.Trigger>
        <Select.Value placeholder="Select one" numberOfLines={1} />
        <Select.TriggerIndicator />
      </Select.Trigger>
      <Select.Portal>
        <Select.Overlay />
        <Select.Content width="trigger">
          <Select.ListLabel className="mb-2">Choose a state</Select.ListLabel>
          {/* Sized to the items (`flex: 0`); shrinks and scrolls when Popover.Content caps the height. */}
          <ScrollView layout={{ flex: 0, flexShrink: 1 }}>
            <ScrollViewContent>
              {states.map((state, index) => (
                <Fragment key={state.value}>
                  <Select.Item value={state.value} label={state.label} />
                  {index < states.length - 1 && <Separator />}
                </Fragment>
              ))}
            </ScrollViewContent>
          </ScrollView>
        </Select.Content>
      </Select.Portal>
    </>
  )
  return selectionMode === 'multiple' ? (
    <Select selectionMode="multiple" value={values} onValueChange={setValues}>
      {content}
    </Select>
  ) : (
    <Select value={value} onValueChange={setValue}>
      {content}
    </Select>
  )
}

const SingleSelectContent = () => (
  <View className="flex-1 px-5 justify-center">
    <Label className="ms-1.5 mb-1" isRequired>
      State
    </Label>
    <FieldSelect />
  </View>
)

const MultipleSelectContent = () => (
  <View className="flex-1 px-5 justify-center">
    <Label className="ms-1.5 mb-1" isRequired>
      States
    </Label>
    <FieldSelect selectionMode="multiple" />
  </View>
)

const CountryRow = ({ country }: { country: Country }) => (
  <View className="flex-1 flex-row items-center gap-3">
    <Text className="text-2xl">{country.flag}</Text>
    <Text className="text-sm text-muted w-10">{country.code}</Text>
    <Text className="text-base text-foreground flex-1">{country.label}</Text>
  </View>
)

const CountryTriggerLabel = ({ country, placeholder }: { country?: Country; placeholder: string }) =>
  country ? (
    <View className="flex-row items-center gap-2">
      <Text className="text-base">{country.flag}</Text>
      <Text className="text-sm text-accent font-medium">{country.code}</Text>
    </View>
  ) : (
    <Text className="text-accent">{placeholder}</Text>
  )

const CountryItems = () =>
  COUNTRIES.map((country) => (
    <Select.Item key={country.value} value={country.value} label={country.label}>
      <CountryRow country={country} />
      <Select.ItemIndicator />
    </Select.Item>
  ))

const PresentationContent = () => {
  const [popoverValue, setPopoverValue] = useState<Country>()
  const [dialogValue, setDialogValue] = useState<Country>()
  const findCountry = (option: SelectOption) => COUNTRIES.find((country) => country.value === option?.value)

  return (
    <View className="flex-1 px-5 justify-center">
      <View className="flex-row gap-4">
        <Select
          value={popoverValue}
          onValueChange={(option) => setPopoverValue(findCountry(option))}
          className="flex-1"
        >
          <Select.Trigger variant="unstyled" render={<Button variant="secondary" />}>
            <CountryTriggerLabel country={popoverValue} placeholder="Popover" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Overlay />
            <Select.Content width={300} placement="top" align="start" alignOffset={-20} layout={{ height: 250 }}>
              <ScrollView>
                <ScrollViewContent>
                  <CountryItems />
                </ScrollViewContent>
              </ScrollView>
            </Select.Content>
          </Select.Portal>
        </Select>

        <Select
          presentation="dialog"
          value={dialogValue}
          onValueChange={(option) => setDialogValue(findCountry(option))}
          className="flex-1"
        >
          <Select.Trigger variant="unstyled" render={<Button variant="tertiary" />}>
            <CountryTriggerLabel country={dialogValue} placeholder="Dialog" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Overlay className="bg-black/40" />
            <Select.Content presentation="dialog" className="gap-2" layout={{ height: 420 }}>
              <View className="flex-row items-center justify-between mb-2">
                <Select.ListLabel>Country</Select.ListLabel>
                <Select.Close variant="ghost" />
              </View>
              <ScrollView>
                <ScrollViewContent>
                  <CountryItems />
                </ScrollViewContent>
              </ScrollView>
            </Select.Content>
          </Select.Portal>
        </Select>
      </View>
    </View>
  )
}

const PlacementSelect = ({ placeholder, placement }: { placeholder: string; placement: PopoverPlacement }) => (
  <Select className="flex-1">
    <Select.Trigger variant="unstyled" render={<Button variant="secondary" />}>
      <Select.Value placeholder={placeholder} numberOfLines={1} className="text-accent" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Overlay />
      <Select.Content placement={placement} width={200} layout={{ height: 220 }}>
        <ScrollView>
          <ScrollViewContent>
            {US_STATES.map((state) => (
              <Select.Item key={state.value} value={state.value} label={state.label} />
            ))}
          </ScrollViewContent>
        </ScrollView>
      </Select.Content>
    </Select.Portal>
  </Select>
)

const PlacementContent = () => (
  <View className="flex-1 px-5 items-center justify-center">
    <View className="w-full gap-4">
      <View className="flex-row justify-between gap-4">
        <PlacementSelect placeholder="Top" placement="top" />
        <PlacementSelect placeholder="Left" placement="left" />
      </View>
      <View className="flex-row justify-between gap-4">
        <PlacementSelect placeholder="Right" placement="right" />
        <PlacementSelect placeholder="Bottom" placement="bottom" />
      </View>
    </View>
  </View>
)

const AlignSelect = ({ placeholder, align }: { placeholder: string; align: PopoverAlign }) => (
  <Select className="flex-1">
    <Select.Trigger variant="unstyled" render={<Button variant="secondary" />}>
      <Select.Value placeholder={placeholder} numberOfLines={1} className="text-accent" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Overlay />
      <Select.Content placement="bottom" align={align} width={200}>
        {US_STATES.slice(0, 3).map((state) => (
          <Select.Item key={state.value} value={state.value} label={state.label} />
        ))}
      </Select.Content>
    </Select.Portal>
  </Select>
)

const AlignmentContent = () => (
  <View className="flex-1 px-5 items-center justify-center">
    <View className="flex-row gap-4">
      <AlignSelect placeholder="Start" align="start" />
      <AlignSelect placeholder="Center" align="center" />
      <AlignSelect placeholder="End" align="end" />
    </View>
  </View>
)

const SELECT_VARIANTS: UsageVariant[] = [
  { value: 'single-select', label: 'Single select', Content: SingleSelectContent },
  { value: 'multiple-select', label: 'Multiple select', Content: MultipleSelectContent },
  { value: 'presentation', label: 'Presentation variants', Content: PresentationContent },
  { value: 'placement-options', label: 'Placement options', Content: PlacementContent },
  { value: 'alignment-options', label: 'Alignment options', Content: AlignmentContent },
]

export function SelectScreen() {
  return <UsageVariantList data={SELECT_VARIANTS} />
}
