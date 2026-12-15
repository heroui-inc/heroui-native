jest.mock('../../../helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
}));

import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, Fragment, memo, StrictMode } from 'react';
import { Committed, createCommitCounter } from 'test-utils';
import { Root } from '../input-otp';
import { useRootState, useSlotState, useStore } from '../input-otp.hooks';
import type { RootRef } from '../input-otp.types';

describe.each([
  ['default', Fragment],
  ['StrictMode', StrictMode],
] as const)('slot subscriptions (%s)', (_mode, wrapper) => {
  it('retargets an empty slot and releases its subscription on removal', async () => {
    let store!: ReturnType<typeof useStore>;
    const commits = createCommitCounter();
    const ref = createRef<RootRef>();

    function Digit({ index }: { index: number }) {
      store = useStore();
      useSlotState(index);
      return null;
    }

    const tree = (index?: number) => (
      <Root ref={ref} maxLength={4}>
        {index !== undefined && (
          <Committed id="digit" counter={commits}>
            <Digit index={index} />
          </Committed>
        )}
      </Root>
    );
    const { rerender } = await render(tree(0), { wrapper });
    expect(countSubscribers(store.slotAt(0))).toBe(1);
    await rerender(tree(1));
    expect(countSubscribers(store.slotAt(0))).toBe(0);
    expect(countSubscribers(store.slotAt(1))).toBe(1);

    commits.clear();
    await act(() => ref.current!.setValue('1'));
    expect(commits.size).toBe(0);
    await act(() => ref.current!.setValue('12'));
    expect(commits.ids()).toEqual(['digit']);

    await rerender(tree());
    expect(countSubscribers(store.slotAt(1))).toBe(0);
  });

  it('isolates the character and moving caret while keeping the public snapshot current', async () => {
    let state!: ReturnType<typeof useRootState>;
    let store!: ReturnType<typeof useStore>;
    const commits = createCommitCounter();
    const Read = memo(function Read() {
      store = useStore();
      state = useRootState();
      return null;
    });
    function Slot({ index }: { index: number }) {
      useSlotState(index);
      return null;
    }
    const children = (
      <>
        <Read />
        {[0, 1, 2, 3].map((index) => (
          <Committed key={index} id={String(index)} counter={commits}>
            <Slot index={index} />
          </Committed>
        ))}
      </>
    );
    const tree = (isInvalid = false) => (
      <Root
        maxLength={4}
        placeholder="abcd"
        isInvalid={isInvalid}
        onChange={jest.fn()}
      >
        {children}
      </Root>
    );
    const { rerender, unmount } = await render(tree(), { wrapper });
    const initial = state;
    commits.clear();
    await rerender(tree());
    expect(Object.is(state, initial)).toBe(true);
    expect(commits.size).toBe(0);

    const input = screen.getByLabelText(/One-time passcode/);
    await fireEvent(input, 'focus');
    expect(commits.ids()).toEqual(['0']);
    commits.clear();
    await fireEvent.changeText(input, '1');
    expect(commits.ids()).toEqual(['0', '1']);
    expect(state.slots[0]?.char).toBe('1');
    expect(state.slots[1]?.isCaretVisible).toBe(true);
    expect(state.slots[2]).toBe(initial.slots[2]);
    commits.clear();
    await fireEvent(input, 'blur');
    expect(commits.ids()).toEqual(['1']);
    expect(state.slots[1]?.placeholderChar).toBe('b');

    commits.clear();
    await rerender(tree(true));
    expect(commits.ids()).toEqual(['0', '1', '2', '3']);
    expect(state.isInvalid).toBe(true);
    await unmount();
    expect(countSubscribers(store.value)).toBe(0);
    expect(countSubscribers(store.settings)).toBe(0);
  });
});
