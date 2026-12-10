/**
 * Accessibility of the Tabs primitive, through the queries assistive
 * technology relies on: roles, accessible names, the selected and disabled
 * states, the trigger ↔ panel link, and what is hidden from the
 * accessibility tree (deselected panels kept by `<Activity>`, the
 * decorative indicator).
 *
 * The tab list and the panels are containers: they carry their `role` but
 * must not be `accessible` (that would merge their children into one focus
 * stop), so `getByRole` (which matches accessibility elements only) cannot
 * find them; they are checked by their `role` prop. React Native folds
 * `aria-selected` / `aria-disabled` into `accessibilityState`, which is what
 * the native view (and these tests) see.
 */
import {
  isHiddenFromAccessibility,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { Text } from 'react-native';
import { pressByTestId, renderModes } from 'test-utils';
import { Content, Indicator, Label, List, Root, Trigger } from '../tabs';

const TABS = [
  { value: 'general', label: 'General' },
  { value: 'appearance', label: 'Appearance' },
  { value: 'profile', label: 'Profile' },
];

function AccessibleTabs({
  defaultValue = 'general',
  disabledValue,
  disableActivity,
  onValueChange,
}: {
  defaultValue?: string;
  disabledValue?: string;
  disableActivity?: boolean;
  onValueChange?: (value: string) => void;
}) {
  return (
    <Root defaultValue={defaultValue} onValueChange={onValueChange}>
      <List testID="list">
        <Indicator testID="indicator" />
        {TABS.map(({ value, label }) => (
          <Trigger
            key={value}
            value={value}
            testID={`trigger-${value}`}
            disabled={value === disabledValue}
          >
            <Label testID={`label-${value}`}>{label}</Label>
          </Trigger>
        ))}
      </List>
      {TABS.map(({ value, label }) => (
        <Content
          key={value}
          value={value}
          testID={`panel-${value}`}
          disableActivity={disableActivity}
        >
          <Text>{label} settings</Text>
        </Content>
      ))}
    </Root>
  );
}

const tab = (name: string) => screen.getByRole('tab', { name });

/**
 * Panels a screen reader can reach: queries skip elements hidden from
 * accessibility by default (`display: none` from a hidden `<Activity>`).
 */
const byRole = (role: string) =>
  screen.queryAllByTestId(/^panel-/).filter((node) => node.props.role === role);

describe('Tabs accessibility: roles and names', () => {
  it('exposes a tablist with one tab per trigger, named by its label', async () => {
    await render(<AccessibleTabs />);

    const list = screen.getByTestId('list');
    expect(list.props.role).toBe('tablist');
    const tabs = within(list).getAllByRole('tab');
    expect(tabs).toHaveLength(TABS.length);
    for (const { label } of TABS) {
      expect(within(list).getByRole('tab', { name: label })).toBeTruthy();
    }
  });

  it('exposes only the selected panel as a tabpanel', async () => {
    await render(<AccessibleTabs defaultValue="appearance" />);

    const panels = byRole('tabpanel');
    expect(panels).toHaveLength(1);
    expect(panels[0]!.props.testID).toBe('panel-appearance');
  });

  it('hides the decorative indicator from assistive technology', async () => {
    await render(<AccessibleTabs />);

    const indicator = screen.getByTestId('indicator', {
      includeHiddenElements: true,
    });
    expect(indicator.props.role).toBe('presentation');
    expect(isHiddenFromAccessibility(indicator)).toBe(true);
  });
});

describe('Tabs accessibility: states', () => {
  it('marks exactly one tab as selected', async () => {
    await render(<AccessibleTabs defaultValue="profile" />);

    expect(
      screen.getAllByRole('tab', { selected: true }).map((t) => t.props.testID)
    ).toEqual(['trigger-profile']);
    expect(tab('Profile').props.accessibilityState.selected).toBe(true);
    expect(tab('General').props.accessibilityState.selected).toBe(false);
  });

  it('moves the selected state with the selection', async () => {
    await render(<AccessibleTabs />);

    await pressByTestId('trigger-appearance');

    expect(screen.getByRole('tab', { selected: true })).toBe(tab('Appearance'));
    expect(tab('General').props.accessibilityState.selected).toBe(false);
  });

  it('announces a disabled tab and ignores activating it', async () => {
    const onValueChange = jest.fn();
    await render(
      <AccessibleTabs disabledValue="profile" onValueChange={onValueChange} />
    );

    const profile = screen.getByRole('tab', {
      name: 'Profile',
      disabled: true,
    });
    expect(profile.props.accessibilityState.disabled).toBe(true);
    expect(screen.getAllByRole('tab', { disabled: false })).toHaveLength(2);

    await pressByTestId('trigger-profile');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole('tab', { selected: true })).toBe(tab('General'));
  });
});

describe('Tabs accessibility: trigger ↔ panel link', () => {
  it('labels the visible panel with its trigger', async () => {
    await render(<AccessibleTabs defaultValue="appearance" />);

    const panel = byRole('tabpanel')[0]!;
    expect(panel.props['aria-labelledby']).toBe(
      tab('Appearance').props.nativeID
    );
  });

  it('gives every trigger a unique id, also across two Tabs', async () => {
    await render(
      <>
        <AccessibleTabs />
        <AccessibleTabs />
      </>
    );

    const ids = screen.getAllByRole('tab').map((t) => t.props.nativeID);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('links each label to its trigger', async () => {
    await render(<AccessibleTabs />);

    for (const { value } of TABS) {
      const trigger = screen.getByTestId(`trigger-${value}`);
      const label = screen.getByTestId(`label-${value}`);
      expect(label.props['aria-labelledby']).toBe(trigger.props.nativeID);
      expect(label.props.nativeID).toBe(`${trigger.props.nativeID}-label`);
    }
  });
});

describe.each(renderModes)(
  'Tabs accessibility: hidden panels, %s',
  (_mode, renderIn) => {
    it('removes a deselected panel kept by Activity from the accessibility tree', async () => {
      await renderIn(<AccessibleTabs />);

      await pressByTestId('trigger-appearance');

      // Still mounted (state kept), but not reachable by a screen reader.
      const hidden = screen.getByTestId('panel-general', {
        includeHiddenElements: true,
      });
      expect(isHiddenFromAccessibility(hidden)).toBe(true);
      expect(screen.queryByText('General settings')).toBeNull();
      expect(byRole('tabpanel')).toHaveLength(1);
      expect(screen.getByText('Appearance settings')).toBeTruthy();
    });

    it('exposes the panel again when its tab comes back', async () => {
      await renderIn(<AccessibleTabs />);

      await pressByTestId('trigger-appearance');
      await pressByTestId('trigger-general');

      const panel = byRole('tabpanel')[0]!;
      expect(panel.props.testID).toBe('panel-general');
      expect(isHiddenFromAccessibility(panel)).toBe(false);
    });
  }
);
