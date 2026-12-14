import { useLingui } from '@lingui/react/macro';
import { Image as ExpoImage } from 'expo-image';
import {
  Accordion,
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  Chip,
  cn,
  Dialog,
  Label,
  ListGroup,
  Menu,
  mergeProps,
  Popover,
  PressableFeedback,
  Radio,
  RadioGroup,
  Select,
  Surface,
  Switch,
  Tabs,
  TagGroup,
} from 'heroui-native';
import {
  useCallback,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
  type PropsWithChildren,
} from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AppText } from '../../../components/app-text';
import { ScreenScrollView } from '../../../components/screen-scroll-view';

const AVATAR_URI = 'https://img.heroui.chat/image/avatar?w=400&h=400&u=23';
const BROKEN_URI = 'https://invalid.invalid/none.png';

const TAB_FIRST = 'tab-first';
const TAB_SECOND = 'tab-second';
const TAB_VALUES = [TAB_FIRST, TAB_SECOND];
const RADIO_FIRST = 'radio-standard';
const RADIO_SECOND = 'radio-express';
const TAG_IDS = ['tag-react', 'tag-vue', 'tag-svelte'];

/** Who handled the press, in the order the handlers ran */
const PART = 'part';
const ELEMENT = 'element';

const PART_STYLE = { borderWidth: 2 };
const ELEMENT_STYLE = { borderRadius: 4 };

/**
 * An animated part resolves its classes into `style` before it renders, so
 * the element's own `className` loses to them: the element marks itself
 * with a style, which wins.
 */
const DASHED_STYLE = {
  borderWidth: 1.5,
  borderStyle: 'dashed',
  borderColor: '#0485f7',
} as const;

// ------------------------------------------------------------------------------
// Elements the parts render as. Each has a dashed outline, so a replaced
// element is easy to tell from the part's own.

type OutlinedPressableProps = Omit<
  ComponentProps<typeof Pressable>,
  'children'
> & {
  className?: string;
  children?: React.ReactNode;
};

const OutlinedPressable = ({
  className,
  children,
  ...props
}: OutlinedPressableProps) => (
  <Pressable
    className={cn(
      'flex-row items-center justify-center gap-2 rounded-xl border border-dashed border-accent px-4 py-2.5',
      className
    )}
    {...props}
  >
    {typeof children === 'string' ? (
      <AppText className="text-accent font-medium">{children}</AppText>
    ) : (
      children
    )}
  </Pressable>
);

const OutlinedView = ({
  className,
  ...props
}: ComponentProps<typeof View> & { className?: string }) => (
  <View
    className={cn('rounded-xl border border-dashed border-accent', className)}
    {...props}
  />
);

// ------------------------------------------------------------------------------

const Section = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <View className="gap-4">
    <AppText className="text-lg font-semibold text-foreground">{title}</AppText>
    {children}
  </View>
);

const Case = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <View className="gap-2">
    <AppText className="text-sm text-muted">{title}</AppText>
    {children}
  </View>
);

const Status = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-row gap-2">
    <AppText className="text-sm text-muted">{label}</AppText>
    <AppText className="text-sm text-foreground font-medium">{value}</AppText>
  </View>
);

const OverlayBody = ({ text }: { text: string }) => (
  <AppText className="text-foreground">{text}</AppText>
);

// ------------------------------------------------------------------------------
// 1. Triggers rendered as a Button: the element form

const TriggersAsElement = () => {
  const { t } = useLingui();
  const [selected, setSelected] = useState<
    { value: string; label: string } | undefined
  >();

  return (
    <Section title={t`1. Triggers, element form`}>
      <Case title={t`Popover, Dialog, Menu and Select triggers as a Button`}>
        <View className="flex-row flex-wrap gap-3">
          <Popover>
            <Popover.Trigger render={<Button variant="secondary" />}>
              {t`Popover`}
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Overlay />
              <Popover.Content presentation="popover" width={240}>
                <OverlayBody text={t`Popover opened by a Button`} />
              </Popover.Content>
            </Popover.Portal>
          </Popover>

          <Dialog>
            <Dialog.Trigger render={<Button variant="secondary" />}>
              {t`Dialog`}
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay />
              <Dialog.Content>
                <Dialog.Close
                  variant="ghost"
                  className="absolute top-3 inset-e-2.5 z-50"
                />
                <Dialog.Title>{t`Dialog opened by a Button`}</Dialog.Title>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog>

          <Menu>
            <Menu.Trigger render={<Button variant="secondary" />}>
              {t`Menu`}
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Overlay />
              <Menu.Content presentation="popover" width={200}>
                <Menu.Item>
                  <Menu.ItemTitle>{t`First action`}</Menu.ItemTitle>
                </Menu.Item>
                <Menu.Item>
                  <Menu.ItemTitle>{t`Second action`}</Menu.ItemTitle>
                </Menu.Item>
              </Menu.Content>
            </Menu.Portal>
          </Menu>

          <Select value={selected} onValueChange={setSelected}>
            <Select.Trigger
              variant="unstyled"
              render={<Button variant="secondary" />}
            >
              {selected?.label ?? t`Select`}
            </Select.Trigger>
            <Select.Portal>
              <Select.Overlay />
              <Select.Content presentation="popover" width={200}>
                <Select.Item value="one" label={t`Option one`} />
                <Select.Item value="two" label={t`Option two`} />
              </Select.Content>
            </Select.Portal>
          </Select>
        </View>
      </Case>

      <Case title={t`A disabled trigger disables the Button it renders`}>
        <Popover>
          <Popover.Trigger
            isDisabled
            render={<Button variant="secondary" className="self-start" />}
          >
            {t`Disabled trigger`}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Overlay />
            <Popover.Content presentation="popover" width={240}>
              <OverlayBody text={t`This should never open`} />
            </Popover.Content>
          </Popover.Portal>
        </Popover>
      </Case>
    </Section>
  );
};

// ------------------------------------------------------------------------------
// 2. How the element form merges props

const ElementMerging = () => {
  const { t } = useLingui();
  const [calls, setCalls] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isElementRefSet, setIsElementRefSet] = useState(false);
  const [isPartRefSet, setIsPartRefSet] = useState(false);

  const elementRef = useCallback((node: unknown) => {
    setIsElementRefSet(node != null);
  }, []);
  const partRef = useCallback((node: unknown) => {
    setIsPartRefSet(node != null);
  }, []);

  return (
    <Section title={t`2. Element form: merged props`}>
      <Case
        title={t`Both press handlers run (the element first), classes and styles combine, both refs connect`}
      >
        <Popover isOpen={isOpen} onOpenChange={setIsOpen}>
          <Popover.Trigger
            ref={partRef}
            className="bg-accent-soft"
            style={PART_STYLE}
            onPress={() => setCalls((current) => [...current, PART])}
            render={
              <OutlinedPressable
                ref={elementRef}
                className="self-start"
                style={ELEMENT_STYLE}
                onPress={() => setCalls((current) => [...current, ELEMENT])}
              />
            }
          >
            {t`Press to record the order`}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Overlay />
            <Popover.Content presentation="popover" width={240}>
              <OverlayBody text={t`The trigger still opens the popover`} />
            </Popover.Content>
          </Popover.Portal>
        </Popover>
        <Status label={t`Handler order`} value={calls.join(' > ') || '-'} />
        <Status label={t`Popover open`} value={String(isOpen)} />
        <Status label={t`Part ref set`} value={String(isPartRefSet)} />
        <Status label={t`Element ref set`} value={String(isElementRefSet)} />
        <Button
          size="sm"
          variant="tertiary"
          className="self-start"
          onPress={() => setCalls([])}
        >
          {t`Reset order`}
        </Button>
      </Case>
    </Section>
  );
};

// ------------------------------------------------------------------------------
// 3. The function form: props and the part's state

const FunctionForm = () => {
  const { t } = useLingui();
  const [isSwitchOn, setIsSwitchOn] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const [tab, setTab] = useState(TAB_FIRST);
  const [tags, setTags] = useState<Set<string | number>>(
    new Set(TAG_IDS.slice(0, 1))
  );

  return (
    <Section title={t`3. Function form: state`}>
      <Case title={t`Popover trigger: filled while open (isOpen)`}>
        <Popover>
          <Popover.Trigger
            render={(props, { isOpen }) => (
              <OutlinedPressable
                {...props}
                className={cn('self-start', isOpen && 'bg-accent-soft')}
              >
                {isOpen ? t`Open` : t`Closed`}
              </OutlinedPressable>
            )}
          />
          <Popover.Portal>
            <Popover.Overlay />
            <Popover.Content presentation="popover" width={240}>
              <OverlayBody text={t`The trigger reads isOpen`} />
            </Popover.Content>
          </Popover.Portal>
        </Popover>
      </Case>

      <Case title={t`Dialog trigger as a Button: primary while open (isOpen)`}>
        <Dialog>
          <Dialog.Trigger
            render={(props, { isOpen }) => (
              <Button
                {...props}
                className="self-start"
                variant={isOpen ? 'primary' : 'secondary'}
              />
            )}
          >
            {t`Function form Button`}
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content>
              <Dialog.Close
                variant="ghost"
                className="absolute top-3 inset-e-2.5 z-50"
              />
              <Dialog.Title>{t`Opened by a function form Button`}</Dialog.Title>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </Case>

      <Case title={t`PressableFeedback: label follows isPressed`}>
        <PressableFeedback
          render={(props, { isPressed }) => (
            <OutlinedPressable {...props} className="self-start">
              {isPressed ? t`Pressed` : t`Not pressed`}
            </OutlinedPressable>
          )}
        />
      </Case>

      <Case title={t`Switch and Checkbox roots: isSelected`}>
        <View className="flex-row items-center gap-4">
          <Switch
            isSelected={isSwitchOn}
            onSelectedChange={setIsSwitchOn}
            render={(props, { isSelected }) => (
              <Pressable
                {...props}
                style={
                  mergeProps(props, {
                    style: { borderWidth: isSelected ? 2 : 0 },
                  }).style
                }
              />
            )}
          />
          <Status label={t`Switch`} value={String(isSwitchOn)} />
          <Checkbox
            isSelected={isChecked}
            onSelectedChange={setIsChecked}
            render={(props, { isSelected }) => (
              <Pressable
                {...props}
                accessibilityLabel={isSelected ? t`Checked` : t`Unchecked`}
              />
            )}
          />
          <Status label={t`Checkbox`} value={String(isChecked)} />
        </View>
      </Case>

      <Case title={t`Accordion trigger: isExpanded`}>
        <Accordion className="w-full">
          <Accordion.Item value="one">
            <Accordion.Trigger
              render={(props, { isExpanded }) => (
                <OutlinedPressable {...props} className="justify-between">
                  <AppText className="text-foreground">
                    {isExpanded ? t`Expanded` : t`Collapsed`}
                  </AppText>
                  <Accordion.Indicator />
                </OutlinedPressable>
              )}
            />
            <Accordion.Content>
              <OverlayBody text={t`Accordion content`} />
            </Accordion.Content>
          </Accordion.Item>
        </Accordion>
      </Case>

      <Case title={t`Tabs triggers: isSelected`}>
        <Tabs value={tab} onValueChange={setTab}>
          <Tabs.List>
            <Tabs.Indicator />
            {TAB_VALUES.map((value) => (
              <Tabs.Trigger
                key={value}
                value={value}
                render={(props, { isSelected }) => (
                  <Pressable {...props}>
                    <Tabs.Label>
                      {value === TAB_FIRST ? t`First` : t`Second`}
                      {isSelected ? ' *' : ''}
                    </Tabs.Label>
                  </Pressable>
                )}
              />
            ))}
          </Tabs.List>
          <Tabs.Content value={TAB_FIRST}>
            <OverlayBody text={t`First tab content`} />
          </Tabs.Content>
          <Tabs.Content value={TAB_SECOND}>
            <OverlayBody text={t`Second tab content`} />
          </Tabs.Content>
        </Tabs>
      </Case>

      <Case title={t`Tag items: dashed outline, filled while selected`}>
        <TagGroup
          aria-label={t`Frameworks`}
          selectionMode="multiple"
          selectedKeys={tags}
          onSelectionChange={setTags}
        >
          <TagGroup.List>
            {TAG_IDS.map((id) => (
              <TagGroup.Item
                key={id}
                id={id}
                render={(props, { isSelected }) => (
                  <Pressable
                    {...props}
                    className={cn(
                      props.className,
                      'border border-dashed border-accent',
                      isSelected && 'bg-accent-soft'
                    )}
                  />
                )}
              >
                <TagGroup.ItemLabel>{id}</TagGroup.ItemLabel>
              </TagGroup.Item>
            ))}
          </TagGroup.List>
        </TagGroup>
        <Status label={t`Selected tags`} value={[...tags].join(', ') || '-'} />
      </Case>
    </Section>
  );
};

// ------------------------------------------------------------------------------
// 4. A part keeps its own layers and children

const PartsKeepLayers = () => {
  const { t } = useLingui();
  const [presses, setPresses] = useState(0);
  const [selected, setSelected] = useState<
    { value: string; label: string } | undefined
  >();

  return (
    <Section title={t`4. Parts keep their layers`}>
      <Case title={t`Button as another Pressable: highlight and ripple stay`}>
        <View className="flex-row flex-wrap gap-3">
          <Button
            variant="secondary"
            render={<Pressable style={DASHED_STYLE} />}
            onPress={() => setPresses((count) => count + 1)}
          >
            {t`Highlight`}
          </Button>
          <Button
            variant="tertiary"
            feedbackVariant="scale-ripple"
            render={(props) => (
              <Pressable
                {...props}
                style={mergeProps(props, { style: DASHED_STYLE }).style}
              />
            )}
            onPress={() => setPresses((count) => count + 1)}
          >
            {t`Ripple`}
          </Button>
        </View>
        <Status label={t`Button presses`} value={String(presses)} />
      </Case>

      <Case title={t`Surface as an animated view: the background layer stays`}>
        <Surface
          className="gap-1"
          background={<Surface.Background className="bg-accent-soft" />}
          render={<Animated.View entering={FadeIn.duration(600)} />}
        >
          <AppText className="text-foreground font-medium">
            {t`Surface content`}
          </AppText>
          <AppText className="text-muted">
            {t`Tinted by its own background layer`}
          </AppText>
        </Surface>
      </Case>

      <Case title={t`Card as an outlined view`}>
        <Card render={<OutlinedView />}>
          <Card.Body>
            <Card.Title>{t`Card title`}</Card.Title>
            <Card.Description>{t`Card description`}</Card.Description>
          </Card.Body>
        </Card>
      </Case>

      <Case
        title={t`Select trigger as a Pressable: the background layer stays`}
      >
        <Select value={selected} onValueChange={setSelected}>
          <Select.Trigger
            background={<View className="absolute inset-0 bg-accent-soft" />}
            render={
              <Pressable className="border border-dashed border-accent" />
            }
          >
            <Select.Value placeholder={t`Pick an option`} />
            <Select.TriggerIndicator />
          </Select.Trigger>
          <Select.Portal>
            <Select.Overlay />
            <Select.Content presentation="popover" width={200}>
              <Select.Item value="one" label={t`Option one`} />
              <Select.Item value="two" label={t`Option two`} />
            </Select.Content>
          </Select.Portal>
        </Select>
      </Case>
    </Section>
  );
};

// ------------------------------------------------------------------------------
// 5. Image host: Avatar.Image as expo-image

const ImageHost = () => {
  const { t } = useLingui();

  return (
    <Section title={t`5. Image: expo-image`}>
      <Case title={t`Default image, element form, function form (isLoaded)`}>
        <View className="flex-row items-center gap-4">
          <Avatar alt={t`Default image`}>
            <Avatar.Image source={{ uri: AVATAR_URI }} />
            <Avatar.Fallback>A</Avatar.Fallback>
          </Avatar>
          <Avatar alt={t`Element form`}>
            <Avatar.Image
              source={{ uri: AVATAR_URI }}
              render={<ExpoImage contentFit="cover" />}
            />
            <Avatar.Fallback>B</Avatar.Fallback>
          </Avatar>
          <Avatar alt={t`Function form`}>
            <Avatar.Image
              source={{ uri: AVATAR_URI }}
              render={({ ref, ...props }, { isLoaded }) => (
                // The ref is typed for React Native's Image
                <ExpoImage
                  {...props}
                  ref={ref as never}
                  contentFit="cover"
                  accessibilityLabel={isLoaded ? t`Loaded` : t`Loading`}
                />
              )}
            />
            <Avatar.Fallback>C</Avatar.Fallback>
          </Avatar>
          <Avatar alt={t`Broken image`}>
            <Avatar.Image
              source={{ uri: BROKEN_URI }}
              render={<ExpoImage contentFit="cover" />}
            />
            <Avatar.Fallback>D</Avatar.Fallback>
          </Avatar>
        </View>
      </Case>
    </Section>
  );
};

// ------------------------------------------------------------------------------
// 6. Containers, and the pressables that got `render` in v2

const ContainersAndPressables = () => {
  const { t } = useLingui();
  const [chipPresses, setChipPresses] = useState(0);
  const [rowPresses, setRowPresses] = useState(0);

  return (
    <Section title={t`6. Containers, Chip and list rows`}>
      <Case title={t`Alert root as an outlined view`}>
        <Alert status="accent" render={<OutlinedView />}>
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{t`Outlined alert`}</Alert.Title>
            <Alert.Description>
              {t`Its title and description keep their own text elements`}
            </Alert.Description>
          </Alert.Content>
        </Alert>
      </Case>

      <Case title={t`Chip as another Pressable, element and function form`}>
        <View className="flex-row items-center gap-3">
          <Chip
            variant="secondary"
            render={<Pressable style={DASHED_STYLE} />}
            onPress={() => setChipPresses((count) => count + 1)}
          >
            {t`Element chip`}
          </Chip>
          <Chip
            variant="secondary"
            onPress={() => setChipPresses((count) => count + 1)}
            render={(props, { isPressed }) => (
              <Pressable
                {...props}
                style={
                  mergeProps(props, {
                    style: isPressed ? DASHED_STYLE : undefined,
                  }).style
                }
              />
            )}
          >
            {t`Dashed while pressed`}
          </Chip>
        </View>
        <Status label={t`Chip presses`} value={String(chipPresses)} />
      </Case>

      <Case title={t`List row as another Pressable`}>
        <ListGroup>
          <ListGroup.Item
            render={<Pressable style={DASHED_STYLE} />}
            onPress={() => setRowPresses((count) => count + 1)}
          >
            <ListGroup.ItemContent>
              <ListGroup.ItemTitle>{t`Element row`}</ListGroup.ItemTitle>
              <ListGroup.ItemDescription>
                {t`Press to count`}
              </ListGroup.ItemDescription>
            </ListGroup.ItemContent>
            <ListGroup.ItemSuffix />
          </ListGroup.Item>
        </ListGroup>
        <Status label={t`Row presses`} value={String(rowPresses)} />
      </Case>
    </Section>
  );
};

// ------------------------------------------------------------------------------
// 7. Nested render, and a render function that reads fresh values

const NestedAndFresh = () => {
  const { t } = useLingui();
  const [count, setCount] = useState(0);
  const nestedRef = useRef<ComponentRef<typeof Pressable>>(null);
  const [isNestedRefSet, setIsNestedRefSet] = useState(false);

  return (
    <Section title={t`7. Nested and fresh values`}>
      <Case
        title={t`Dialog trigger, rendered as PressableFeedback, rendered as a Pressable`}
      >
        <Dialog>
          <Dialog.Trigger
            ref={nestedRef}
            onLayout={() => setIsNestedRefSet(nestedRef.current != null)}
            render={
              <PressableFeedback
                className="self-start"
                render={<OutlinedPressable />}
              />
            }
          >
            <AppText className="text-accent font-medium">
              {t`Nested trigger`}
            </AppText>
            <PressableFeedback.Highlight />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay />
            <Dialog.Content>
              <Dialog.Close
                variant="ghost"
                className="absolute top-3 inset-e-2.5 z-50"
              />
              <Dialog.Title>{t`Opened through two renders`}</Dialog.Title>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
        <Status label={t`Nested ref set`} value={String(isNestedRefSet)} />
      </Case>

      <Case
        title={t`A render function on an animated part shows the latest count`}
      >
        <View className="flex-row items-center gap-3">
          <PressableFeedback
            onPress={() => setCount((value) => value + 1)}
            render={(props) => (
              <OutlinedPressable {...props}>
                {`${t`Count`} ${count}`}
              </OutlinedPressable>
            )}
          />
          <Button
            size="sm"
            variant="tertiary"
            onPress={() => setCount((value) => value + 1)}
          >
            {t`Add from outside`}
          </Button>
          <Status label={t`Count`} value={String(count)} />
        </View>
      </Case>
    </Section>
  );
};

// ------------------------------------------------------------------------------
// 8. Parts that had no asChild: overlay content, groups

const NewlyRenderable = () => {
  const { t } = useLingui();
  const [shipping, setShipping] = useState(RADIO_FIRST);
  const [styles, setStyles] = useState<Set<string | number>>(new Set());

  return (
    <Section title={t`8. Parts that had no asChild`}>
      <Case title={t`Dialog overlay and content replaced`}>
        <Dialog>
          <Dialog.Trigger
            render={<Button variant="secondary" className="self-start" />}
          >
            {t`Outlined dialog`}
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay render={<Animated.View />} />
            <Dialog.Content render={<OutlinedView />}>
              <Dialog.Close
                variant="ghost"
                className="absolute top-3 inset-e-2.5 z-50"
              />
              <Dialog.Title>{t`Content in an outlined view`}</Dialog.Title>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </Case>

      <Case title={t`Radio group root as an outlined view`}>
        <RadioGroup
          value={shipping}
          onValueChange={setShipping}
          render={<OutlinedView className="p-3" />}
        >
          <RadioGroup.Item value={RADIO_FIRST}>
            <Label>
              <Label.Text>{t`Standard`}</Label.Text>
            </Label>
            <Radio />
          </RadioGroup.Item>
          <RadioGroup.Item value={RADIO_SECOND}>
            <Label>
              <Label.Text>{t`Express`}</Label.Text>
            </Label>
            <Radio />
          </RadioGroup.Item>
        </RadioGroup>
        <Status label={t`Shipping`} value={shipping} />
      </Case>

      <Case title={t`Menu group as an outlined view`}>
        <Menu>
          <Menu.Trigger
            render={<Button variant="secondary" className="self-start" />}
          >
            {t`Grouped menu`}
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Overlay />
            <Menu.Content presentation="popover" width={220}>
              <Menu.Group
                selectionMode="multiple"
                selectedKeys={styles}
                onSelectionChange={setStyles}
                render={<OutlinedView />}
              >
                <Menu.Item id="style-bold">
                  <Menu.ItemIndicator />
                  <Menu.ItemTitle>{t`Bold`}</Menu.ItemTitle>
                </Menu.Item>
                <Menu.Item id="style-italic">
                  <Menu.ItemIndicator />
                  <Menu.ItemTitle>{t`Italic`}</Menu.ItemTitle>
                </Menu.Item>
              </Menu.Group>
            </Menu.Content>
          </Menu.Portal>
        </Menu>
        <Status
          label={t`Selected styles`}
          value={[...styles].join(', ') || '-'}
        />
      </Case>
    </Section>
  );
};

// ------------------------------------------------------------------------------

export default function RenderPropScreen() {
  return (
    <ScreenScrollView contentContainerClassName="gap-10 pt-4">
      <TriggersAsElement />
      <ElementMerging />
      <FunctionForm />
      <PartsKeepLayers />
      <ImageHost />
      <ContainersAndPressables />
      <NestedAndFresh />
      <NewlyRenderable />
    </ScreenScrollView>
  );
}
