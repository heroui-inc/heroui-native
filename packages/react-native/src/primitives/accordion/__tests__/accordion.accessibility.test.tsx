/**
 * Accessibility of the Accordion primitive, through the queries assistive
 * technology relies on: roles, accessible names, the expanded and disabled
 * states, the trigger ↔ region link, what is hidden from the accessibility
 * tree (collapsed content, the decorative indicator), and unique ids.
 *
 * The header and the content region are containers: they carry their
 * `role` but are not `accessible` (that would merge their children into
 * one focus stop), so `getByRole` (which matches accessibility elements
 * only) cannot find them; they are checked by their `role` prop. React
 * Native folds `aria-expanded` / `aria-disabled` into `accessibilityState`,
 * which is what the native view (and these tests) see.
 */
import {
  act,
  isHiddenFromAccessibility,
  render,
  screen,
} from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import { pressByTestId, renderModes } from 'test-utils';
import { Content, Header, Indicator, Item, Root, Trigger } from '../accordion';
import type { RootProps } from '../accordion.types';

const ITEMS = [
  { value: 'shipping', title: 'Shipping' },
  { value: 'returns', title: 'Returns' },
  { value: 'warranty', title: 'Warranty' },
];

function Faq({
  disabledValue,
  ...props
}: RootProps & { disabledValue?: string }) {
  return (
    <Root {...props}>
      {ITEMS.map(({ value, title }) => (
        <Item key={value} value={value} isDisabled={value === disabledValue}>
          <Header testID={`header-${value}`}>
            <Trigger testID={`trigger-${value}`}>
              <Text>{title}</Text>
              <Indicator testID={`indicator-${value}`} />
            </Trigger>
          </Header>
          <Content testID={`region-${value}`}>
            <Text>{title} details</Text>
          </Content>
        </Item>
      ))}
    </Root>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
/** Regions a screen reader can reach (collapsed content is unmounted). */
const regions = () =>
  screen
    .queryAllByTestId(/^region-/)
    .filter((node) => node.props.role === 'region');

describe('Accordion accessibility: roles and names', () => {
  it('exposes one button per item, named by its trigger content', async () => {
    await render(<Faq />);

    expect(screen.getAllByRole('button')).toHaveLength(ITEMS.length);
    for (const { title } of ITEMS) {
      expect(button(title)).toBeTruthy();
    }
  });

  it('wraps each trigger in a heading', async () => {
    await render(<Faq />);

    for (const { value } of ITEMS) {
      expect(screen.getByTestId(`header-${value}`).props.role).toBe('heading');
    }
  });

  it('hides the decorative indicator from assistive technology', async () => {
    await render(<Faq defaultValue="shipping" />);

    const indicator = screen.getByTestId('indicator-shipping', {
      includeHiddenElements: true,
    });
    expect(indicator.props.role).toBe('presentation');
    expect(isHiddenFromAccessibility(indicator)).toBe(true);
  });
});

describe('Accordion accessibility: expanded and disabled states', () => {
  it('reports the expanded state on the button and the heading', async () => {
    await render(<Faq defaultValue="returns" />);

    expect(screen.getByRole('button', { expanded: true })).toBe(
      button('Returns')
    );
    expect(
      screen
        .getAllByRole('button', { expanded: false })
        .map((b) => b.props.testID)
    ).toEqual(['trigger-shipping', 'trigger-warranty']);
    expect(screen.getByTestId('header-returns').props['aria-expanded']).toBe(
      true
    );
  });

  it('moves the expanded state with a press', async () => {
    await render(<Faq defaultValue="returns" />);

    await pressByTestId('trigger-warranty');

    expect(screen.getByRole('button', { expanded: true })).toBe(
      button('Warranty')
    );
    expect(button('Returns').props.accessibilityState.expanded).toBe(false);
  });

  it('reports every expanded item in multiple mode', async () => {
    await render(<Faq selectionMode="multiple" defaultValue={['shipping']} />);

    await pressByTestId('trigger-warranty');

    expect(
      screen
        .getAllByRole('button', { expanded: true })
        .map((b) => b.props.testID)
    ).toEqual(['trigger-shipping', 'trigger-warranty']);
  });

  it('announces a disabled item and ignores activating it', async () => {
    const onValueChange = jest.fn();
    await render(<Faq disabledValue="returns" onValueChange={onValueChange} />);

    const returns = screen.getByRole('button', {
      name: 'Returns',
      disabled: true,
    });
    expect(returns.props.accessibilityState.disabled).toBe(true);
    expect(screen.getAllByRole('button', { disabled: false })).toHaveLength(2);

    await pressByTestId('trigger-returns');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(returns.props.accessibilityState.expanded).toBe(false);
  });

  it('announces every item as disabled when the root is disabled', async () => {
    await render(<Faq isDisabled />);

    expect(screen.getAllByRole('button', { disabled: true })).toHaveLength(
      ITEMS.length
    );
  });

  it('updates the expanded state for a controlled value set from outside', async () => {
    let select: ((value: string) => void) | undefined;
    function Controlled() {
      const [value, setValue] = useState<string | undefined>('shipping');
      select = setValue;
      return <Faq value={value} onValueChange={setValue} />;
    }
    await render(<Controlled />);

    await act(() => select?.('warranty'));

    expect(screen.getByRole('button', { expanded: true })).toBe(
      button('Warranty')
    );
  });
});

describe('Accordion accessibility: trigger ↔ region link', () => {
  it('labels the expanded region with its trigger', async () => {
    await render(<Faq defaultValue="shipping" />);

    const [region] = regions();
    expect(region!.props.testID).toBe('region-shipping');
    expect(region!.props['aria-labelledby']).toBe(
      button('Shipping').props.nativeID
    );
  });

  it('gives every trigger a unique id, also across two accordions', async () => {
    await render(
      <>
        <Faq />
        <Faq />
      </>
    );

    const ids = screen.getAllByRole('button').map((b) => b.props.nativeID);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe.each(renderModes)(
  'Accordion accessibility: collapsed content, %s',
  (_mode, renderIn) => {
    it('keeps collapsed content out of the accessibility tree', async () => {
      await renderIn(<Faq defaultValue="shipping" />);

      expect(regions().map((r) => r.props.testID)).toEqual(['region-shipping']);
      expect(screen.queryByText('Returns details')).toBeNull();
    });

    it('exposes the region when its item expands and removes it on collapse', async () => {
      await renderIn(<Faq />);

      await pressByTestId('trigger-returns');
      expect(regions().map((r) => r.props.testID)).toEqual(['region-returns']);
      expect(screen.getByText('Returns details')).toBeTruthy();

      await pressByTestId('trigger-returns');
      expect(regions()).toHaveLength(0);
    });
  }
);
