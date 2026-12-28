// Mirrors example/src/app/(home)/components/tabs.tsx from the React Native example.
// RN fades each tab's content in and animates the container's height (Reanimated layout
// animations); NitroUI has neither yet, so the content switches without a transition.
import { useState, type ReactNode } from 'react'
import { View } from 'nitro-ui-renderer'
import {
  Button,
  cn,
  ControlField,
  Description,
  FieldError,
  Input,
  Label,
  Radio,
  RadioGroup,
  Tabs,
  TextField,
} from 'heroui-nitro'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { useHeaderInset } from '../helpers/header-inset'

type Variant = 'primary' | 'secondary'

const TabTrigger = ({ value, label }: { value: string; label: string }) => (
  <Tabs.Trigger value={value}>
    <Tabs.Label>{label}</Tabs.Label>
  </Tabs.Trigger>
)

const CheckboxField = ({
  isSelected,
  onSelectedChange,
  title,
  description,
}: {
  isSelected: boolean
  onSelectedChange: (value: boolean) => void
  title: string
  description: string
}) => (
  <ControlField isSelected={isSelected} onSelectedChange={onSelectedChange}>
    <ControlField.Indicator variant="checkbox" />
    <View className="flex-1">
      <Label>
        <Label.Text>{title}</Label.Text>
      </Label>
      <Description>{description}</Description>
    </View>
  </ControlField>
)

const RadioOption = ({ value, label }: { value: string; label: string }) => (
  <RadioGroup.Item value={value} className="self-start">
    <Radio />
    <Label>
      <Label.Text>{label}</Label.Text>
    </Label>
  </RadioGroup.Item>
)

const RadioSection = ({
  value,
  onValueChange,
  title,
  description,
  className,
  children,
}: {
  value: string
  onValueChange: (value: string) => void
  title: string
  description: string
  className?: string
  children: ReactNode
}) => (
  <RadioGroup value={value} onValueChange={onValueChange} className={className}>
    <View className="mb-2">
      <Label>
        <Label.Text>{title}</Label.Text>
      </Label>
      <Description>{description}</Description>
    </View>
    <View className="gap-3">{children}</View>
  </RadioGroup>
)

function TabsContent({ variant }: { variant: Variant }) {
  const [activeTab, setActiveTab] = useState('general')

  const [showSidebar, setShowSidebar] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(false)

  const [theme, setTheme] = useState('auto')
  const [fontSize, setFontSize] = useState('medium')

  const [accountActivity, setAccountActivity] = useState(true)
  const [mentions, setMentions] = useState(true)
  const [directMessages, setDirectMessages] = useState(false)
  const [marketingEmail, setMarketingEmail] = useState(false)

  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [errors, setErrors] = useState<{ name?: string; username?: string }>({})

  const updateProfile = () => {
    const next: typeof errors = {}
    if (!name.trim()) next.name = 'Name is required'
    if (!username.trim()) next.username = 'Username is required'
    else if (!/^[a-zA-Z0-9_]{3,20}$/.test(username))
      next.username = 'Username must be 3-20 characters (letters, numbers, underscore only)'
    setErrors(next)
    if (Object.keys(next).length === 0) console.log('Profile updated:', { name, username })
  }

  return (
    <Tabs
      variant={variant}
      value={activeTab}
      onValueChange={setActiveTab}
      className={cn('gap-1.5', variant === 'secondary' && 'gap-0')}
    >
      <Tabs.List className={cn(variant === 'secondary' && 'mx-4')}>
        <Tabs.ScrollView contentContainerClassName="gap-1">
          <Tabs.Indicator />
          <TabTrigger value="general" label="General" />
          <TabTrigger value="appearance" label="Appearance" />
          <TabTrigger value="notifications" label="Notifications" />
          <TabTrigger value="profile" label="Profile" />
        </Tabs.ScrollView>
      </Tabs.List>
      <View
        className={cn('px-2 py-6', variant === 'secondary' && 'px-5 border border-foreground/10 rounded-2xl')}
        style={{ cornerCurve: 'continuous' }}
      >
        <Tabs.Content value="general" className="gap-6">
          <TextField>
            <Label>
              <Label.Text>Homepage</Label.Text>
            </Label>
            <Input defaultValue="heroui.com" />
          </TextField>
          <CheckboxField
            isSelected={showSidebar}
            onSelectedChange={setShowSidebar}
            title="Show sidebar"
            description="Display the sidebar navigation panel"
          />
          <CheckboxField
            isSelected={showStatusBar}
            onSelectedChange={setShowStatusBar}
            title="Show status bar"
            description="Display the status bar at the bottom"
          />
        </Tabs.Content>

        <Tabs.Content value="appearance" className="gap-6">
          <RadioSection
            value={theme}
            onValueChange={setTheme}
            title="Theme"
            description="Select your preferred color theme"
            className="mb-6"
          >
            <RadioOption value="auto" label="Auto" />
            <RadioOption value="light" label="Light" />
            <RadioOption value="dark" label="Dark" />
          </RadioSection>
          <RadioSection
            value={fontSize}
            onValueChange={setFontSize}
            title="Font Size"
            description="Adjust the text size throughout the app"
          >
            <RadioOption value="small" label="Small" />
            <RadioOption value="medium" label="Medium" />
            <RadioOption value="large" label="Large" />
          </RadioSection>
        </Tabs.Content>

        <Tabs.Content value="notifications" className="gap-6">
          <CheckboxField
            isSelected={accountActivity}
            onSelectedChange={setAccountActivity}
            title="Account activity"
            description="Notifications about your account activity"
          />
          <CheckboxField
            isSelected={mentions}
            onSelectedChange={setMentions}
            title="Mentions"
            description="When someone mentions you in a comment"
          />
          <CheckboxField
            isSelected={directMessages}
            onSelectedChange={setDirectMessages}
            title="Direct messages"
            description="Notifications for new direct messages"
          />
          <CheckboxField
            isSelected={marketingEmail}
            onSelectedChange={setMarketingEmail}
            title="Marketing email"
            description="Receive emails about new features and updates"
          />
        </Tabs.Content>

        <Tabs.Content value="profile" className="gap-6">
          <TextField isRequired isInvalid={!!errors.name}>
            <Label>
              <Label.Text>Name</Label.Text>
            </Label>
            <Input
              onTextChanged={({ text }) => {
                setName(text)
                if (errors.name) setErrors((previous) => ({ ...previous, name: undefined }))
              }}
              placeholder="Enter your full name"
            />
            <FieldError>{errors.name}</FieldError>
          </TextField>
          <TextField isRequired isInvalid={!!errors.username}>
            <Label>
              <Label.Text>Username</Label.Text>
            </Label>
            <Input
              onTextChanged={({ text }) => {
                setUsername(text)
                if (errors.username) setErrors((previous) => ({ ...previous, username: undefined }))
              }}
              placeholder="Enter username"
              autoCapitalize="none"
            />
            <Description hideOnInvalid>3-20 characters, letters, numbers only</Description>
            <FieldError>{errors.username}</FieldError>
          </TextField>
          <Button variant="secondary" size="sm" className="self-start px-6" onPress={updateProfile}>
            <Button.Label className="text-base">Update profile</Button.Label>
          </Button>
        </Tabs.Content>
      </View>
    </Tabs>
  )
}

const TabsVariantContent = ({ variant }: { variant: 'primary' | 'secondary' }) => {
  const headerInset = useHeaderInset()

  return (
    <View className="flex-1 px-5" layout={{ paddingTop: headerInset + 20 }}>
      <TabsContent variant={variant} />
    </View>
  )
}

const PrimaryVariantContent = () => <TabsVariantContent variant="primary" />

const SecondaryVariantContent = () => <TabsVariantContent variant="secondary" />

const TABS_VARIANTS: UsageVariant[] = [
  { value: 'primary-variant', label: 'Primary variant', Content: PrimaryVariantContent },
  { value: 'secondary-variant', label: 'Secondary variant', Content: SecondaryVariantContent },
]

export function TabsScreen() {
  return <UsageVariantList data={TABS_VARIANTS} />
}
