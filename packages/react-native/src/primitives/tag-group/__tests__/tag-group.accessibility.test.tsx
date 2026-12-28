/**
 * Accessibility of the TagGroup primitive, through the queries assistive
 * technology relies on: roles, accessible names, the selected and disabled
 * states, the remove button, and unique ids.
 *
 * The list is a container: it carries `role="list"` but is not
 * `accessible` (that would merge the tags into one focus stop), so it is
 * checked by its `role` prop. React Native folds `aria-selected` /
 * `aria-disabled` into `accessibilityState`, which is what the native view
 * (and these tests) see.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import { pressByTestId, renderModes } from 'test-utils';
import { Item, List, RemoveButton, Root } from '../tag-group';
import type { RootProps } from '../tag-group.types';

const TAGS = [
  { value: 'news', label: 'News' },
  { value: 'travel', label: 'Travel' },
  { value: 'gaming', label: 'Gaming' },
];

function Tags({
  disabledValue,
  removable = false,
  ...props
}: RootProps & { disabledValue?: string; removable?: boolean }) {
  return (
    <Root {...props}>
      <List testID="list">
        {TAGS.map(({ value, label }) => (
          <Item
            key={value}
            value={value}
            isDisabled={value === disabledValue}
            testID={`tag-${value}`}
          >
            <Text>{label}</Text>
            {removable && <RemoveButton testID={`remove-${value}`} />}
          </Item>
        ))}
      </List>
    </Root>
  );
}

const tag = (name: string) => screen.getByRole('listitem', { name });

describe('TagGroup accessibility: roles and names', () => {
  it('exposes one list item per tag, named by its content', async () => {
    await render(<Tags selectionMode="single" />);

    expect(screen.getAllByRole('listitem')).toHaveLength(TAGS.length);
    for (const { label } of TAGS) {
      expect(tag(label)).toBeTruthy();
    }
  });

  it('marks the container as a list', async () => {
    await render(<Tags selectionMode="single" />);

    expect(screen.getByTestId('list').props.role).toBe('list');
  });

  it('exposes a remove button per tag', async () => {
    await render(<Tags removable onRemove={() => {}} />);

    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(
      TAGS.length
    );
  });
});

describe('TagGroup accessibility: remove action', () => {
  // VoiceOver merges a tag's children into one element, so the remove
  // button inside it is not focusable on its own.
  const removeAction = (name: string) =>
    fireEvent(tag(name), 'accessibilityAction', {
      nativeEvent: { actionName: 'remove' },
    });

  it('offers a Remove action on each tag when the group has onRemove', async () => {
    await render(<Tags onRemove={() => {}} />);

    expect(tag('News').props.accessibilityActions).toEqual([
      { name: 'remove', label: 'Remove' },
    ]);
  });

  it('removes the tag through the action', async () => {
    const onRemove = jest.fn();
    await render(<Tags onRemove={onRemove} />);

    await removeAction('Travel');

    expect(onRemove).toHaveBeenCalledWith('travel');
  });

  it('offers no Remove action without onRemove or on a disabled tag', async () => {
    const onRemove = jest.fn();
    const { rerender } = await render(<Tags />);
    expect(tag('News').props.accessibilityActions).toBeUndefined();

    await rerender(<Tags onRemove={onRemove} disabledValue="news" />);
    expect(tag('News').props.accessibilityActions).toBeUndefined();
    await removeAction('News');

    expect(onRemove).not.toHaveBeenCalled();
  });
});

describe('TagGroup accessibility: selected and disabled states', () => {
  it('reports the selected tag', async () => {
    await render(<Tags selectionMode="single" defaultValue="travel" />);

    expect(screen.getByRole('listitem', { selected: true })).toBe(
      tag('Travel')
    );
    expect(screen.getAllByRole('listitem', { selected: false })).toHaveLength(
      2
    );
  });

  it('moves the selected state with a press', async () => {
    await render(<Tags selectionMode="single" defaultValue="travel" />);

    await pressByTestId('tag-gaming');

    expect(screen.getByRole('listitem', { selected: true })).toBe(
      tag('Gaming')
    );
  });

  it('reports every selected tag in multiple mode', async () => {
    await render(<Tags selectionMode="multiple" defaultValue={['news']} />);

    await pressByTestId('tag-gaming');

    expect(
      screen
        .getAllByRole('listitem', { selected: true })
        .map((node) => node.props.testID)
    ).toEqual(['tag-news', 'tag-gaming']);
  });

  it('reports no selected state when selection is off', async () => {
    await render(<Tags />);

    expect(tag('News').props.accessibilityState.selected).toBeUndefined();
  });

  it('announces a disabled tag and ignores activating it', async () => {
    const onValueChange = jest.fn();
    await render(
      <Tags
        selectionMode="single"
        disabledValue="travel"
        onValueChange={onValueChange}
      />
    );

    expect(
      screen.getByRole('listitem', { name: 'Travel', disabled: true })
    ).toBeTruthy();
    await pressByTestId('tag-travel');

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('announces the remove button of a disabled tag as disabled', async () => {
    await render(<Tags removable onRemove={() => {}} isDisabled />);

    expect(
      screen.getAllByRole('button', { name: 'Remove', disabled: true })
    ).toHaveLength(TAGS.length);
  });

  it('updates the selected state for a controlled value set from outside', async () => {
    let select: ((value: string) => void) | undefined;
    function Controlled() {
      const [value, setValue] = useState<string | undefined>('news');
      select = setValue;
      return (
        <Tags selectionMode="single" value={value} onValueChange={setValue} />
      );
    }
    await render(<Controlled />);

    await act(() => select?.('gaming'));

    expect(screen.getByRole('listitem', { selected: true })).toBe(
      tag('Gaming')
    );
  });
});

describe('TagGroup accessibility: ids', () => {
  it('gives every tag a unique id, also across two groups', async () => {
    await render(
      <>
        <Tags selectionMode="single" />
        <Tags selectionMode="single" />
      </>
    );

    const ids = screen.getAllByRole('listitem').map((n) => n.props.nativeID);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe.each(renderModes)('TagGroup accessibility, %s', (_mode, renderIn) => {
  it('keeps the selected state in sync after presses', async () => {
    await renderIn(<Tags selectionMode="multiple" />);

    await pressByTestId('tag-news');
    await pressByTestId('tag-news');

    expect(screen.queryAllByRole('listitem', { selected: true })).toHaveLength(
      0
    );
  });
});
