import type { ReactElement } from 'react';
import { Button, Card, Input, Popover, Surface, Text } from './setup/components';
import { box, device, render, screen } from './setup/render';

test('components follow the color scheme', async () => {
  await render(
    <Surface>
      <Text>Surface</Text>
    </Surface>
  );
  expect(box('Surface')).toHaveStyle({ background: '#ffffff' });
  expect(screen.getByText('Surface')).toHaveProp('color', '#18181b');

  await device.setColorScheme('dark');
  expect(box('Surface')).toHaveStyle({ background: '#18181b' });
  expect(screen.getByText('Surface')).toHaveProp('color', '#fcfcfc');
});

describe('shadows come from the theme', () => {
  const cases: [string, ReactElement][] = [
    [
      'surface',
      <Surface>
        <Text>Target</Text>
      </Surface>,
    ],
    [
      'card',
      <Card>
        <Text>Target</Text>
      </Card>,
    ],
    [
      'overlay',
      <Popover isDefaultOpen>
        <Popover.Trigger>
          <Text>Open</Text>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content>
            <Text>Target</Text>
          </Popover.Content>
        </Popover.Portal>
      </Popover>,
    ],
  ];

  test.each(cases)('%s', async (_name, element) => {
    await render(element);
    const light = box('Target').props.style.boxShadow;
    expect(light.length).toBeGreaterThan(0);

    await device.setColorScheme('dark');
    expect(box('Target').props.style.boxShadow).not.toEqual(light);
  });

  test('a transparent surface has none', async () => {
    await render(
      <Surface variant="transparent">
        <Text>Target</Text>
      </Surface>
    );

    expect(box('Target').props.style.boxShadow).toBeUndefined();
  });

  test('a style overrides them', async () => {
    await render(
      <Surface style={{ boxShadow: [] }}>
        <Text>Target</Text>
      </Surface>
    );

    expect(box('Target')).toHaveStyle({ boxShadow: [] });
  });
});

test('variants and className choose the colors', async () => {
  await render(
    <>
      <Button>Primary</Button>
      <Button variant="danger">Danger</Button>
      <Button className="bg-success">Custom</Button>
    </>
  );
  const backgrounds = ['Primary', 'Danger', 'Custom'].map((label) => box(label).props.style.background);

  expect(backgrounds[0]).toBe('#0485f7');
  expect(new Set(backgrounds).size).toBe(3);
});

test('an invalid input takes the danger border', async () => {
  await render(<Input placeholder="valid" />);
  const valid = screen.getByPlaceholderText('valid').parent!.props.style.borderColor;

  await screen.rerender(<Input placeholder="valid" isInvalid />);

  expect(screen.getByPlaceholderText('valid').parent!.props.style.borderColor).not.toBe(valid);
});
