// Mirrors example/src/app/(home)/components/switch.tsx from the React Native example.
// RN uses logical insets (inset-s/e); NitroUI does not apply them yet, so these use left/right.
// The ON/OFF labels slide in with FadeInLeft/Right in RN; here they zoom in like the icons.
import { Fragment, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { ControlField, Description, Label, Separator, Surface, Switch, Text } from 'heroui-nitro'
import { GlyphIcon } from '../components/glyph-icon'
import { Icon } from '../components/icon'
import { UsageVariantList, type UsageVariant } from '../components/usage-variants'
import { ZoomIn } from '../components/zoom-in'

type Field = { key: string; title: string; description: string; disabled?: boolean }

function SwitchFields({ fields, initial }: { fields: Field[]; initial: Record<string, boolean> }) {
  const [values, setValues] = useState(initial)
  return (
    <View className="flex-1 items-center justify-center px-5">
      <Surface className="py-5 w-full">
        {fields.map((field, index) => (
          <Fragment key={field.key}>
            {index > 0 && <Separator className="my-4" />}
            <ControlField
              isSelected={values[field.key]}
              onSelectedChange={(value) => setValues((previous) => ({ ...previous, [field.key]: value }))}
              isDisabled={field.disabled}
            >
              <View className="flex-1">
                <Label>
                  <Label.Text>{field.title}</Label.Text>
                </Label>
                <Description>{field.description}</Description>
              </View>
              <ControlField.Indicator />
            </ControlField>
          </Fragment>
        ))}
      </Surface>
    </View>
  )
}

const DefaultContent = () => (
  <SwitchFields
    fields={[
      { key: 'notifications', title: 'Enable notifications', description: 'Receive push notifications about your account activity' },
      { key: 'darkMode', title: 'Dark mode', description: 'Switch between light and dark theme' },
      { key: 'autoUpdate', title: 'Auto-update', description: 'Automatically download and install updates' },
    ]}
    initial={{ notifications: false, darkMode: false, autoUpdate: true }}
  />
)

const StatesContent = () => (
  <SwitchFields
    fields={[
      { key: 'email', title: 'Email notifications', description: 'Receive notifications via email' },
      { key: 'push', title: 'Push notifications', description: 'This feature is currently unavailable', disabled: true },
    ]}
    initial={{ email: true, push: false }}
  />
)

const CustomStylesContent = () => {
  const [icon, setIcon] = useState(true)
  const [contentIcon, setContentIcon] = useState(true)
  const [contentText, setContentText] = useState(true)

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View className="gap-16 items-center">
        <Switch isSelected={icon} onSelectedChange={setIcon}>
          <Switch.Thumb>
            {icon ? (
              <ZoomIn key="check">
                <Icon name="check" size={12} color="accent" />
              </ZoomIn>
            ) : (
              <ZoomIn key="x">
                <GlyphIcon family="ionicons" name="close" size={14} color="muted" />
              </ZoomIn>
            )}
          </Switch.Thumb>
        </Switch>

        <Switch
          isSelected={contentIcon}
          onSelectedChange={setContentIcon}
          className="w-[56px] h-[32px]"
          animation={{ backgroundColor: { value: ['#172554', '#eab308'] } }}
        >
          <Switch.Thumb
            className="size-[22px]"
            animation={{ left: { value: 4, springConfig: { damping: 30, stiffness: 300, mass: 1 } } }}
          />
          <Switch.StartContent className="left-2">
            {contentIcon && (
              <ZoomIn key="sun">
                <GlyphIcon family="ionicons" name="sunny" size={16} color="#854d0e" />
              </ZoomIn>
            )}
          </Switch.StartContent>
          <Switch.EndContent className="right-2">
            {!contentIcon && (
              <ZoomIn key="moon">
                <GlyphIcon family="ionicons" name="moon" size={16} color="#dbeafe" />
              </ZoomIn>
            )}
          </Switch.EndContent>
        </Switch>

        <Switch
          isSelected={contentText}
          onSelectedChange={setContentText}
          className="w-[60px] h-[32px]"
          animation={{ backgroundColor: { value: ['#71717a', '#16a34a'] } }}
        >
          <Switch.Thumb
            className="size-[22px]"
            animation={{
              left: { value: 4, springConfig: { damping: 36, stiffness: 400, mass: 1 } },
              backgroundColor: { value: ['#fff', '#fff'] },
            }}
          />
          <Switch.StartContent className="left-3">
            {contentText && (
              <ZoomIn key="on">
                <Text className="text-xs font-bold text-white">ON</Text>
              </ZoomIn>
            )}
          </Switch.StartContent>
          <Switch.EndContent className="right-2">
            {!contentText && (
              <ZoomIn key="off">
                <Text className="text-xs font-bold text-white">OFF</Text>
              </ZoomIn>
            )}
          </Switch.EndContent>
        </Switch>
      </View>
    </View>
  )
}

const SWITCH_VARIANTS: UsageVariant[] = [
  { value: 'default', label: 'Default', Content: DefaultContent },
  { value: 'states', label: 'States', Content: StatesContent },
  { value: 'custom-styles', label: 'Custom styles', Content: CustomStylesContent },
]

export function SwitchScreen() {
  return <UsageVariantList data={SWITCH_VARIANTS} />
}
