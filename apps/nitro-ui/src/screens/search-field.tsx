// Mirrors example/src/app/(home)/components/search-field.tsx from the React Native example.
import { useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { Description, FieldError, Label, SearchField, Text } from 'heroui-nitro'
import { KeyboardAvoidingContainer } from '../components/keyboard-avoiding-container'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { WithStateToggle } from '../components/with-state-toggle'

const BasicSearchFieldContent = () => {
  const [searchValue, setSearchValue] = useState('')
  return (
    <View className="flex-1 justify-center px-5">
      <KeyboardAvoidingContainer>
        <SearchField value={searchValue} onChange={setSearchValue}>
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Search..." />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </KeyboardAvoidingContainer>
    </View>
  )
}

const WithoutSearchIconContent = () => {
  const [searchValue, setSearchValue] = useState('')
  return (
    <View className="flex-1 justify-center px-5">
      <KeyboardAvoidingContainer>
        <SearchField value={searchValue} onChange={setSearchValue}>
          <SearchField.Group>
            <SearchField.Input placeholder="Search..." />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </KeyboardAvoidingContainer>
    </View>
  )
}

const WithDescriptionContent = () => {
  const [searchValue, setSearchValue] = useState('')
  return (
    <View className="flex-1 justify-center px-5">
      <KeyboardAvoidingContainer>
        <SearchField value={searchValue} onChange={setSearchValue}>
          <Label>Find products</Label>
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Search..." />
            <SearchField.ClearButton />
          </SearchField.Group>
          <Description>Search by name, category, or SKU</Description>
        </SearchField>
      </KeyboardAvoidingContainer>
    </View>
  )
}

const WithValidationContent = () => {
  const [isInvalid, setIsInvalid] = useState(false)
  const [searchValue, setSearchValue] = useState('')
  return (
    <WithStateToggle
      isSelected={isInvalid}
      onSelectedChange={setIsInvalid}
      label="Simulate Error"
      description="Toggle validation error state"
    >
      <View className="flex-1 pt-[55%]">
        <KeyboardAvoidingContainer>
          <SearchField value={searchValue} onChange={setSearchValue} isRequired isInvalid={isInvalid}>
            <Label>Search users</Label>
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Search..." />
              <SearchField.ClearButton />
            </SearchField.Group>
            <Description hideOnInvalid>Enter at least 3 characters to search</Description>
            <FieldError>No results found. Please try a different search term.</FieldError>
          </SearchField>
        </KeyboardAvoidingContainer>
      </View>
    </WithStateToggle>
  )
}

const CustomSearchIconContent = () => {
  const [searchValue, setSearchValue] = useState('')
  return (
    <View className="flex-1 justify-center px-5">
      <KeyboardAvoidingContainer>
        <SearchField value={searchValue} onChange={setSearchValue}>
          <Label>Search</Label>
          <SearchField.Group>
            {/* RN caps the emoji and input at maxFontSizeMultiplier={1.6}; NitroUI has no font scale cap. */}
            <SearchField.SearchIcon>
              <Text className="text-base">🔍</Text>
            </SearchField.SearchIcon>
            {/* RN uses ps-10; logical (start/end) padding is not applied on NitroUI yet. */}
            <SearchField.Input className="pl-10" placeholder="Search..." />
            <SearchField.ClearButton />
          </SearchField.Group>
          <Description>Uses a custom search emoji icon</Description>
        </SearchField>
      </KeyboardAvoidingContainer>
    </View>
  )
}

const DisabledContent = () => {
  const [activeValue, setActiveValue] = useState('')
  return (
    <View className="flex-1 justify-center px-5">
      <KeyboardAvoidingContainer>
        <View className="gap-8">
          <SearchField value={activeValue} onChange={setActiveValue}>
            <Label>Active search</Label>
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Search..." />
              <SearchField.ClearButton />
            </SearchField.Group>
            <Description>Type to search</Description>
          </SearchField>

          <SearchField value="Previous query" isDisabled>
            <Label>Disabled search</Label>
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Search..." />
            </SearchField.Group>
            <Description>Search is temporarily unavailable</Description>
          </SearchField>
        </View>
      </KeyboardAvoidingContainer>
    </View>
  )
}

const SEARCH_FIELD_VARIANTS: UsageVariant[] = [
  { value: 'basic-search-field', label: 'Basic search field', Content: BasicSearchFieldContent },
  { value: 'without-search-icon', label: 'Without search icon', Content: WithoutSearchIconContent },
  { value: 'with-label-and-description', label: 'With label & description', Content: WithDescriptionContent },
  { value: 'with-validation', label: 'With validation', Content: WithValidationContent },
  { value: 'custom-search-icon', label: 'Custom search icon', Content: CustomSearchIconContent },
  { value: 'disabled', label: 'Disabled', Content: DisabledContent },
]

export function SearchFieldScreen() {
  return <UsageVariantList data={SEARCH_FIELD_VARIANTS} />
}
