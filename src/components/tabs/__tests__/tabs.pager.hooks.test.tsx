import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, renderHook } from '@testing-library/react-native';
import { Root, useStore } from '../../../primitives/tabs';
import { usePageState } from '../tabs.pager.hooks';

jest.mock('react-native-reanimated', () => ({}));
jest.mock('../../../helpers/internal/hooks', () => ({}));
jest.mock('../../../helpers/internal/contexts', () => ({}));

const keys = ['a', 'b', 'c', 'd'];

describe('usePageState', () => {
  it('retains a visited page and only renders when its own selection changes', async () => {
    const rendered = jest.fn();
    const { result, unmount } = await renderHook(
      () => {
        rendered(usePageState(keys, 1, 0, false));
        return useStore();
      },
      { wrapper: ({ children }) => <Root defaultValue="a">{children}</Root> }
    );
    const store = result.current;
    const page = store.selected.at('b');
    expect(rendered).toHaveBeenLastCalledWith(null);
    expect(countSubscribers(page)).toBe(1);
    expect(countSubscribers(store.value)).toBe(0);
    rendered.mockClear();

    await act(() => store.setValue('b'));
    await act(() => store.setValue('c'));
    await act(() => store.setValue('d'));
    expect(rendered.mock.calls).toEqual([['selected'], ['loaded']]);
    expect(countSubscribers(page)).toBe(1);
    await unmount();
    expect(countSubscribers(page)).toBe(0);
  });

  it('releases neighbor subscriptions after preloading and retargets a recycled page', async () => {
    const { result, rerender } = await renderHook(
      (position: number) => ({
        state: usePageState(keys, position, 1, false),
        store: useStore(),
      }),
      {
        initialProps: 2,
        wrapper: ({ children }) => <Root defaultValue="a">{children}</Root>,
      }
    );
    const { store } = result.current;
    const subscribers = () =>
      keys.map((key) => countSubscribers(store.selected.at(key)));
    expect(subscribers()).toEqual([0, 1, 1, 1]);
    await act(() => store.setValue('b'));
    expect(result.current.state).toBe('loaded');
    expect(subscribers()).toEqual([0, 0, 1, 0]);
    await rerender(3);
    expect(result.current.state).toBeNull();
    expect(subscribers()).toEqual([0, 0, 1, 1]);
    await act(() => store.setValue('d'));
    expect(result.current.state).toBe('selected');
  });

  it('discards opted-out pages when they leave the preload window', async () => {
    const { result, rerender } = await renderHook(
      (radius: number) => ({
        state: usePageState(keys, 2, radius, true),
        store: useStore(),
      }),
      {
        initialProps: 1,
        wrapper: ({ children }) => <Root defaultValue="a">{children}</Root>,
      }
    );

    expect(result.current.state).toBeNull();
    await act(() => result.current.store.setValue('b'));
    expect(result.current.state).toBe('loaded');
    await rerender(0);
    expect(result.current.state).toBeNull();
    await rerender(Infinity);
    expect(result.current.state).toBe('loaded');
  });
});
