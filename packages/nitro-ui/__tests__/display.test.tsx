import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Chip,
  CloseButton,
  GlassView,
  LinkButton,
  ListGroup,
  ScrollShadow,
  Separator,
  setDisplayScale,
  Surface,
  Text,
  type AvatarImageProps,
  type ScrollShadowProps,
} from './setup/components';
import { allOfType, box, device, nativeState, render, screen, themeColor, userEvent } from './setup/render';

const image = (index = 0) => allOfType('Image')[index]!;

describe('Alert', () => {
  test.each([
    ['default', 'foreground'],
    ['accent', 'accent-soft-foreground'],
    ['success', 'success-soft-foreground'],
    ['warning', 'warning-soft-foreground'],
    ['danger', 'danger-soft-foreground'],
  ] as const)('status %s colors the title and icon', async (status, color) => {
    await render(
      <Alert status={status}>
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>Title</Alert.Title>
          <Alert.Description>Description</Alert.Description>
        </Alert.Content>
      </Alert>
    );

    expect(screen.getByText('Title')).toHaveProp('color', themeColor(color));
    expect(image()).toHaveStyle({ tintColor: themeColor(color) });
    expect(screen.getByText('Description')).toHaveProp('color', themeColor('muted'));
  });

  test('success and warning have their own icons', async () => {
    const icons = new Set();
    for (const status of ['default', 'accent', 'danger', 'success', 'warning'] as const) {
      const { unmount } = await render(
        <Alert status={status}>
          <Alert.Indicator />
        </Alert>
      );
      icons.add(image().props.image);
      await unmount();
    }

    expect(icons.size).toBe(3);
  });

  test('sizes and colors its icon, or replaces it', async () => {
    await render(
      <Alert>
        <Alert.Indicator iconProps={{ size: 30, color: 'red' }} />
      </Alert>
    );
    expect(image()).toHaveLayout({ width: 30, height: 30 });
    expect(image()).toHaveStyle({ tintColor: 'red' });

    await screen.rerender(
      <Alert>
        <Alert.Indicator>
          <Text>Custom</Text>
        </Alert.Indicator>
      </Alert>
    );
    expect(screen.getByText('Custom')).toBeInTheViewTree();
    expect(allOfType('Image')).toHaveLength(0);
  });

  test('draws its background behind the content', async () => {
    await render(
      <Alert
        background={
          <Alert.Background>
            <Text>Background</Text>
          </Alert.Background>
        }
      >
        <Text>Content</Text>
      </Alert>
    );

    expect(box('Content').children).toEqual([box('Background'), screen.getByText('Content')]);
  });
});

describe('Avatar', () => {
  test.each([
    ['sm', 40, 14],
    ['md', 48, 16],
    ['lg', 64, 20],
  ] as const)('size %s is %i points with a %i point icon', async (size, points, icon) => {
    await render(
      <Avatar size={size}>
        <Avatar.Fallback />
      </Avatar>
    );

    expect(image()).toHaveLayout({ width: icon, height: icon });
    expect(image().parent!.parent).toHaveLayout({ width: points, height: points });
  });

  test.each(['default', 'accent', 'success', 'warning', 'danger'] as const)(
    'color %s colors its initials and icon',
    async (color) => {
      const expected = themeColor(`${color}-soft-foreground`);
      await render(
        <Avatar color={color}>
          <Avatar.Fallback>AB</Avatar.Fallback>
        </Avatar>
      );
      expect(screen.getByText('AB')).toHaveProp('color', expected);

      await screen.rerender(
        <Avatar color={color}>
          <Avatar.Fallback />
        </Avatar>
      );
      expect(image()).toHaveStyle({ tintColor: expected });
    }
  );

  test('soft tints its background by color', async () => {
    const background = async (props: { variant?: 'soft'; color?: 'danger' | 'success' }) => {
      const { unmount } = await render(
        <Avatar {...props}>
          <Text>AB</Text>
        </Avatar>
      );
      const color = box('AB').props.style.background;
      await unmount();

      return color;
    };

    expect(await background({ color: 'danger' })).toBe(themeColor('default'));
    expect(await background({ variant: 'soft', color: 'danger' })).not.toBe(themeColor('default'));
    expect(await background({ variant: 'soft', color: 'danger' })).not.toBe(
      await background({ variant: 'soft', color: 'success' })
    );
  });

  test('draws its fallback first, so a loaded image covers it', async () => {
    await render(
      <Avatar background={<Avatar.Background />}>
        <Avatar.Image image={{} as AvatarImageProps['image']} />
        <Avatar.Fallback>AB</Avatar.Fallback>
      </Avatar>
    );
    const fallback = box('AB');

    expect(fallback.parent!.children.slice(1)).toEqual([fallback, image()]);
    expect(image()).toHaveProp('resizeMode', 'cover');
  });
});

describe('Button and Chip', () => {
  test.each([
    ['primary', 'accent', 'accent-foreground'],
    ['secondary', 'default', 'accent-soft-foreground'],
    ['tertiary', 'default', 'default-foreground'],
    ['danger', 'danger', 'danger-foreground'],
    ['danger-soft', 'danger-soft', 'danger-soft-foreground'],
  ] as const)('Button %s takes its colors from the theme', async (variant, background, label) => {
    await render(<Button variant={variant}>Label</Button>);

    expect(box('Label')).toHaveStyle({ background: themeColor(background) });
    expect(screen.getByText('Label')).toHaveProp('color', themeColor(label));
  });

  test('Button outline has a border, ghost has neither border nor background', async () => {
    await render(
      <>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
      </>
    );

    expect(box('Outline')).toHaveLayout({ borderWidth: 1 });
    expect(box('Outline')).toHaveStyle({ borderColor: themeColor('border') });
    expect(box('Ghost')).toHaveLayout({ borderWidth: 0 });
    expect(box('Ghost').props.style.background).toBe(box('Outline').props.style.background);
  });

  test.each([
    ['sm', 40, 14],
    ['md', 48, 16],
    ['lg', 56, 18],
  ] as const)('Button %s is %i points high', async (size, height, fontSize) => {
    await render(<Button size={size}>Label</Button>);

    expect(box('Label')).toHaveLayout({ height });
    expect(screen.getByText('Label')).toHaveProp('fontSize', fontSize);
  });

  test('Button isIconOnly is square', async () => {
    await render(
      <Button isIconOnly>
        <Text>+</Text>
      </Button>
    );

    expect(box('+')).toHaveLayout({ aspectRatio: 1, paddingLeft: 0, paddingRight: 0 });
  });

  test('labels in custom content take the variant and size', async () => {
    await render(
      <>
        <Button variant="danger" size="lg">
          <Button.Label>Button</Button.Label>
        </Button>
        <LinkButton size="sm">
          <LinkButton.Label>Link</LinkButton.Label>
        </LinkButton>
        <Chip color="success" size="lg">
          <Chip.Label>Chip</Chip.Label>
        </Chip>
      </>
    );

    expect(screen.getByText('Button')).toHaveProp('color', themeColor('danger-foreground'));
    expect(screen.getByText('Button')).toHaveProp('fontSize', 18);
    expect(screen.getByText('Link')).toHaveProp('fontSize', 14);
    expect(screen.getByText('Chip')).toHaveProp('color', themeColor('success-foreground'));
    expect(screen.getByText('Chip')).toHaveProp('fontSize', 16);
  });

  describe.each(['accent', 'default', 'success', 'warning', 'danger'] as const)('Chip %s', (color) => {
    test.each([
      ['primary', color, `${color}-foreground`],
      ['secondary', 'default', `${color}-soft-foreground`],
      ['soft', color === 'default' ? 'default' : `${color}-soft`, `${color}-soft-foreground`],
    ] as const)('%s takes its colors from the theme', async (variant, background, label) => {
      await render(
        <Chip variant={variant} color={color}>
          Label
        </Chip>
      );

      expect(box('Label')).toHaveStyle({ background: themeColor(background) });
      expect(screen.getByText('Label')).toHaveProp('color', themeColor(label));
    });

    test('tertiary colors only its label', async () => {
      await render(
        <Chip variant="tertiary" color={color}>
          Label
        </Chip>
      );

      expect(box('Label').props.style.background).not.toBe(themeColor('default'));
      expect(screen.getByText('Label')).toHaveProp('color', themeColor(`${color}-soft-foreground`));
    });
  });

  test.each([
    ['sm', 12],
    ['md', 14],
    ['lg', 16],
  ] as const)('Chip %s has a %i point label', async (size, fontSize) => {
    await render(<Chip size={size}>Label</Chip>);

    expect(screen.getByText('Label')).toHaveProp('fontSize', fontSize);
  });

  test('a Chip without onPress takes no taps', async () => {
    await render(<Chip>Label</Chip>);

    await expect(userEvent.tap(screen.getByText('Label'))).rejects.toThrow();
  });

  test('CloseButton draws an icon with the given size and color', async () => {
    await render(<CloseButton iconProps={{ size: 30, color: 'red' }} />);

    expect(image()).toHaveLayout({ width: 30, height: 30 });
    expect(image()).toHaveStyle({ tintColor: 'red' });
  });
});

describe('Card', () => {
  test('lays out its parts, with a muted description', async () => {
    await render(
      <Card>
        <Card.Header>
          <Card.Title>Title</Card.Title>
        </Card.Header>
        <Card.Body>
          <Card.Description>Description</Card.Description>
        </Card.Body>
        <Card.Footer>
          <Text>Footer</Text>
        </Card.Footer>
      </Card>
    );
    const card = box('Title').parent!;

    expect(card).toHaveStyle({ background: themeColor('surface') });
    expect(card.children).toEqual([box('Title'), box('Description'), box('Footer')]);
    expect(box('Footer')).toHaveLayout({ flexDirection: 'row' });
    expect(screen.getByText('Description')).toHaveProp('color', themeColor('muted'));
  });
});

describe('Surface', () => {
  test.each([
    ['default', 'surface'],
    ['secondary', 'surface-secondary'],
    ['tertiary', 'surface-tertiary'],
  ] as const)('variant %s is the theme color %s', async (variant, color) => {
    await render(
      <Surface variant={variant}>
        <Text>Content</Text>
      </Surface>
    );

    expect(box('Content')).toHaveStyle({ background: themeColor(color) });
  });

  test('shadow-none removes its shadow', async () => {
    await render(
      <Surface className="shadow-none">
        <Text>Content</Text>
      </Surface>
    );

    expect(box('Content').props.style.boxShadow).toBeUndefined();
  });
});

describe('ListGroup', () => {
  test('shows its prefix, texts and a chevron, or a custom suffix', async () => {
    await render(
      <ListGroup>
        <ListGroup.Item>
          <ListGroup.ItemPrefix>
            <Text>Prefix</Text>
          </ListGroup.ItemPrefix>
          <ListGroup.ItemContent>
            <ListGroup.ItemTitle>Title</ListGroup.ItemTitle>
            <ListGroup.ItemDescription>Description</ListGroup.ItemDescription>
          </ListGroup.ItemContent>
          <ListGroup.ItemSuffix />
        </ListGroup.Item>
        <ListGroup.Item>
          <ListGroup.ItemSuffix>
            <Text>Suffix</Text>
          </ListGroup.ItemSuffix>
        </ListGroup.Item>
      </ListGroup>
    );

    expect(screen.getByText('Prefix')).toBeInTheViewTree();
    expect(screen.getByText('Title')).toBeInTheViewTree();
    expect(screen.getByText('Description')).toHaveProp('color', themeColor('muted'));
    expect(screen.getByText('Suffix')).toBeInTheViewTree();
    expect(allOfType('Image')).toHaveLength(1);
    expect(image()).toHaveStyle({ tintColor: themeColor('muted') });
  });

  test('a disabled item takes no presses', async () => {
    await render(
      <ListGroup>
        <ListGroup.Item disabled onPress={() => {}}>
          <Text>Item</Text>
        </ListGroup.Item>
      </ListGroup>
    );

    await expect(userEvent.tap(screen.getByText('Item'))).rejects.toThrow();
  });
});

describe('Separator', () => {
  afterEach(() => setDisplayScale(1));

  const separator = () => screen.root!;

  test.each([
    ['thin', 'horizontal', { height: 1 }],
    ['thin', 'vertical', { width: 1, height: '100%' }],
    ['thick', 'horizontal', { height: 6 }],
    ['thick', 'vertical', { width: 6, height: '100%' }],
  ] as const)('%s and %s', async (variant, orientation, layout) => {
    await render(<Separator variant={variant} orientation={orientation} />);

    expect(separator()).toHaveLayout(layout);
    expect(separator()).toHaveStyle({ background: themeColor('separator') });
  });

  test('takes a custom thickness along its orientation', async () => {
    await render(<Separator thickness={3} />);
    expect(separator()).toHaveLayout({ height: 3 });

    await screen.rerender(<Separator thickness={3} orientation="vertical" />);
    expect(separator()).toHaveLayout({ width: 3 });
  });

  test('a thin one is a single pixel, the others keep their size', async () => {
    setDisplayScale(4);

    await render(<Separator />);
    expect(separator()).toHaveStyle({ scaleY: 0.25 });

    await screen.rerender(<Separator orientation="vertical" />);
    expect(separator()).toHaveStyle({ scaleX: 0.25 });

    await screen.rerender(<Separator variant="thick" />);
    expect(separator().props.style.scaleY).toBeUndefined();
  });
});

describe('Text', () => {
  test('sizes headings above body text', async () => {
    const types = ['h1', 'h2', 'h3', 'h4', 'body', 'body-sm', 'body-xs'] as const;
    await render(
      <>
        {types.map((type) => (
          <Text key={type} type={type}>
            {type}
          </Text>
        ))}
      </>
    );
    const sizes = types.map((type) => screen.getByText(type).props.fontSize as number);

    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    expect(sizes[0]).toBeGreaterThan(sizes[4]!);
    expect(sizes[4]).toBeGreaterThan(sizes[6]!);
  });

  test('takes a color, weight and alignment', async () => {
    await render(
      <Text color="muted" weight="bold" align="center">
        Text
      </Text>
    );

    expect(screen.getByText('Text')).toHaveProp('color', themeColor('muted'));
    expect(screen.getByText('Text')).toHaveProp('fontWeight', 'bold');
    expect(screen.getByText('Text')).toHaveProp('textAlign', 'center');
  });

  test('sets the default iOS renderer, which an app can change', async () => {
    await render(
      <>
        <Text>Default</Text>
        <Text iosRenderer="core-text" numberOfLines={1}>
          Single line
        </Text>
      </>
    );

    expect(screen.getByText('Default')).toHaveProp('iosRenderer', 'label');
    expect(screen.getByText('Single line')).toHaveProp('iosRenderer', 'core-text');
  });
});

describe('GlassView', () => {
  const blur = () => allOfType('BlurView')[0];

  test.runIf(process.env.TEST_PLATFORM === 'ios')('blurs behind its content, following the color scheme', async () => {
    await render(
      <GlassView intensity={50}>
        <Text>Content</Text>
      </GlassView>
    );
    expect(blur()).toHaveProp('intensity', 0.5);
    expect(blur()).toHaveProp('blurStyle', 'light');

    await device.setColorScheme('dark');
    expect(blur()).toHaveProp('blurStyle', 'dark');
  });

  test.runIf(process.env.TEST_PLATFORM === 'android')('paints an opaque color on Android', async () => {
    await render(
      <GlassView>
        <Text>Content</Text>
      </GlassView>
    );

    expect(blur()).toBeUndefined();
    expect(box('Content').props.style.background & 0xff).toBe(0xff);
  });

  test('forceFallbackColor paints the chosen color', async () => {
    await render(
      <GlassView forceFallbackColor fallbackColor="background">
        <Text>Content</Text>
      </GlassView>
    );
    const background = box('Content').props.style.background;
    expect(blur()).toBeUndefined();

    await screen.rerender(
      <GlassView forceFallbackColor fallbackColor="accent">
        <Text>Content</Text>
      </GlassView>
    );
    expect(box('Content')).toHaveStyle({ background: 0x0485f7ff });
    expect(background).not.toBe(0x0485f7ff);
  });
});

describe('ScrollShadow', () => {
  // Every view is 40 points high here, so the content is made 400 to have something to scroll.
  const Example = ({ onScroll, ...props }: Omit<ScrollShadowProps, 'children'> & { onScroll?: () => void }) => (
    <ScrollShadow size={40} {...props}>
      <ScrollView onScroll={onScroll}>
        <ScrollViewContent layout={{ height: 400 }}>
          <Text>Content</Text>
        </ScrollViewContent>
      </ScrollView>
    </ScrollShadow>
  );
  const scrollView = () => allOfType('ScrollView')[0]!;
  const shadows = () =>
    allOfType('View').filter((view) => view.props.style?.background?.type === 'linear-gradient') as [any, any];
  const opacities = () => shadows().map((shadow) => nativeState(shadow).opacity);

  test('shows a shadow where content is out of view', async () => {
    const onScroll = vi.fn();
    await render(<Example onScroll={onScroll} />);
    expect(opacities()).toEqual([0, 1]);

    await userEvent.scrollTo(scrollView(), { y: 100 });
    expect(opacities()).toEqual([1, 1]);

    await userEvent.scrollTo(scrollView(), { y: 360 });
    expect(opacities()).toEqual([1, 0]);
    expect(onScroll).toHaveBeenCalled();
  });

  test.each([
    ['top', [1, 0]],
    ['bottom', [0, 1]],
    ['both', [1, 1]],
    ['none', [0, 0]],
  ] as const)('visibility %s', async (visibility, expected) => {
    await render(<Example visibility={visibility} />);

    await userEvent.scrollTo(scrollView(), { y: 100 });

    expect(opacities()).toEqual(expected);
  });

  test('isEnabled={false} hides both', async () => {
    await render(<Example isEnabled={false} />);

    await userEvent.scrollTo(scrollView(), { y: 100 });

    expect(opacities()).toEqual([0, 0]);
  });

  test('takes a size and lets touches through', async () => {
    await render(<Example size={24} />);

    for (const shadow of shadows()) {
      expect(shadow).toHaveLayout({ height: 24 });
      expect(shadow).toHaveProp('isUserInteractionEnabled', false);
    }
  });

  test('takes a color, or the background of the theme', async () => {
    const firstColor = () => shadows()[0].props.style.background.colors[0];
    await render(<Example color="#ff0000" />);
    expect(firstColor()).toBe(0xff0000ff);

    await screen.rerender(<Example />);
    const light = firstColor();
    await device.setColorScheme('dark');
    expect(firstColor()).not.toBe(light);
  });

  test('goes to the sides with orientation="horizontal"', async () => {
    await render(
      <ScrollShadow size={24} orientation="horizontal">
        <ScrollView>
          <ScrollViewContent layout={{ width: 500 }}>
            <Text>Content</Text>
          </ScrollViewContent>
        </ScrollView>
      </ScrollShadow>
    );
    expect(shadows()[0]).toHaveLayout({ left: 0, width: 24 });
    expect(shadows()[1]).toHaveLayout({ right: 0, width: 24 });

    await userEvent.scrollTo(scrollView(), { x: 100 });
    expect(opacities()).toEqual([1, 1]);
  });
});
