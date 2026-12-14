import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, renderHook } from '@testing-library/react-native';
import { createRef, useImperativeHandle, useState } from 'react';
import { renderModes } from 'test-utils';
import { Root } from '../tabs';
import { useStore } from '../tabs.hooks';
import { usePager } from '../tabs.pager.hooks';
import type { RootRef } from '../tabs.types';

async function setup(controlled = false) {
  const onChange = jest.fn();
  const { result, rerender } = await renderHook(
    (keys: string[]) => ({
      pager: usePager(keys, true, (key) => key === 'c'),
      store: useStore(),
    }),
    {
      initialProps: ['a', 'b', 'c'],
      wrapper: ({ children }) => (
        <Root
          defaultValue="a"
          value={controlled ? 'a' : undefined}
          onValueChange={onChange}
        >
          {children}
        </Root>
      ),
    }
  );
  const native = { setPage: jest.fn(), setPageWithoutAnimation: jest.fn() };
  result.current.pager.ref.current = native;
  const state = (pageScrollState: string) =>
    act(() =>
      result.current.pager.onPageScrollStateChanged({
        nativeEvent: { pageScrollState },
      })
    );
  const selected = (position: number) =>
    act(() =>
      result.current.pager.onPageSelected({ nativeEvent: { position } })
    );
  return { result, rerender, native, onChange, state, selected };
}

describe('usePager', () => {
  it('accepts a late native selection once after idle', async () => {
    const { state, selected, onChange, native } = await setup();
    await state('dragging');
    await state('idle');
    await selected(1);
    await selected(2);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(native.setPageWithoutAnimation).not.toHaveBeenCalled();
  });

  it('lets a press interrupt a drag before its selection arrives', async () => {
    const { state, selected, onChange, result } = await setup();
    await state('dragging');
    await act(() => result.current.store.setValue('b'));
    await state('idle');
    await selected(0);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(result.current.store.value.peek()).toBe('b');
  });

  it('publishes only the settled swipe, never the initial event or programmatic echoes', async () => {
    const { result, native, selected, state, onChange } = await setup();
    await selected(0);
    await state('dragging');
    await selected(1);
    expect(onChange).not.toHaveBeenCalled();
    await state('idle');
    expect(onChange).toHaveBeenCalledWith('b');
    expect(native.setPage).not.toHaveBeenCalled();
    await act(() => result.current.store.setValue('a'));
    expect(native.setPage).toHaveBeenCalledWith(0);
    await selected(1);
    await selected(0);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('restores the accepted page when the controlled parent rejects a swipe', async () => {
    const { result, native, selected, state, onChange } = await setup(true);
    await state('dragging');
    await selected(1);
    await state('idle');
    expect(onChange).toHaveBeenCalledWith('b');
    expect(result.current.store.value.peek()).toBe('a');
    expect(native.setPageWithoutAnimation).toHaveBeenCalledWith(0);
  });

  it('ignores a cancelled swipe and rolls back a disabled destination', async () => {
    const { native, selected, state, onChange } = await setup();
    await state('dragging');
    await state('idle');
    expect(native.setPageWithoutAnimation).not.toHaveBeenCalled();
    await state('dragging');
    await selected(2);
    await state('idle');
    expect(native.setPageWithoutAnimation).toHaveBeenCalledWith(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('remounts at the accepted page when a missing key returns', async () => {
    const { result, rerender, onChange, native } = await setup();
    await rerender(['b', 'c']);
    expect(result.current.pager.initialPage).toBe(-1);
    result.current.pager.ref.current = null;
    await rerender(['b', 'a', 'c']);
    expect(result.current.pager.initialPage).toBe(1);
    expect(result.current.store.value.peek()).toBe('a');
    expect(onChange).not.toHaveBeenCalled();
    expect(native.setPage).not.toHaveBeenCalled();
  });

  it('keeps the same subscription and uses the latest page order', async () => {
    const { result, native, rerender, onChange } = await setup();
    const { store } = result.current;
    const subscribe = jest.spyOn(store.value, 'subscribe');

    await rerender(['a', 'b', 'c']);
    expect(native.setPageWithoutAnimation).not.toHaveBeenCalled();

    await rerender(['c', 'b', 'a']);
    expect(native.setPageWithoutAnimation).toHaveBeenCalledWith(2);
    expect(onChange).not.toHaveBeenCalled();

    await rerender(['b', 'c', 'a']);
    await act(() => store.setValue('b'));

    expect(native.setPage.mock.calls).toEqual([[0]]);
    expect(subscribe).not.toHaveBeenCalled();
    expect(countSubscribers(store.value)).toBe(1);
  });
});

describe.each(renderModes)('Pager selection, %s', (_mode, renderIn) => {
  const keys = ['', 'b', 'c'];
  const enabled = () => false;

  it('navigates without rendering the pager and releases its only subscription', async () => {
    const setPage = jest.fn();
    const renderPager = jest.fn();
    let store!: ReturnType<typeof useStore>;
    function Probe() {
      store = useStore();
      const pager = usePager(keys, true, enabled);
      useImperativeHandle(pager.ref, () => ({
        setPage,
        setPageWithoutAnimation: jest.fn(),
      }));
      renderPager(pager.initialPage);
      return null;
    }

    const { unmount } = await renderIn(
      <Root defaultValue="">
        <Probe />
      </Root>
    );
    expect(countSubscribers(store.value)).toBe(1);
    expect(renderPager).toHaveBeenLastCalledWith(0);
    renderPager.mockClear();
    await act(() => store.setValue('b'));
    await act(() => store.setValue('b'));
    expect(setPage.mock.calls).toEqual([[1]]);
    expect(renderPager).not.toHaveBeenCalled();

    await unmount();
    expect(countSubscribers(store.value)).toBe(0);
    await act(() => store.setValue('c'));
    expect(setPage).toHaveBeenCalledTimes(1);
  });

  it('notifies once for an accepted swipe and never for a rejected swipe or native echo', async () => {
    const ref = createRef<RootRef>();
    const accepted = jest.fn();
    const requested = jest.fn();
    const native = { setPage: jest.fn(), setPageWithoutAnimation: jest.fn() };
    let pager!: ReturnType<typeof usePager>;

    function Probe() {
      pager = usePager(keys, true, enabled);
      useImperativeHandle(pager.ref, () => native);
      return null;
    }
    function Controlled() {
      const [value, setValue] = useState('');
      return (
        <Root
          ref={ref}
          value={value}
          onValueChange={(next) => {
            requested(next);
            if (next === 'b') setValue(next);
          }}
        >
          <Probe />
        </Root>
      );
    }
    const state = (pageScrollState: string) =>
      pager.onPageScrollStateChanged({ nativeEvent: { pageScrollState } });
    const select = (position: number) =>
      pager.onPageSelected({ nativeEvent: { position } });

    await renderIn(<Controlled />);
    const stop = ref.current!.subscribe({ callback: accepted });
    await act(() => {
      state('dragging');
      select(1);
      state('idle');
    });
    expect(ref.current!.getValue()).toBe('b');
    expect(native.setPageWithoutAnimation).not.toHaveBeenCalled();

    await act(() => {
      state('dragging');
      state('idle');
      select(2);
    });
    await act(() => select(1));
    expect(requested.mock.calls).toEqual([['b'], ['c']]);
    expect(accepted.mock.calls).toEqual([['b', '']]);
    expect(ref.current!.getValue()).toBe('b');
    expect(native.setPage).not.toHaveBeenCalled();
    expect(native.setPageWithoutAnimation.mock.calls).toEqual([[1]]);
    stop();
  });
});
