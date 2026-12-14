import { act, render, renderHook, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { createRenderCounter, pressByTestId } from 'test-utils';
import { Root, Trigger } from '../tabs';
import {
  useContentMode,
  useRootContext,
  useRootStore,
  useTriggerState,
} from '../tabs.hooks';

describe('Tabs primitive hooks', () => {
  it('does not retain a panel skipped by a same-turn selection change', async () => {
    const { result } = await renderHook(
      () => {
        const store = useRootStore();
        return {
          select: store.setValue,
          mode: useContentMode(store, 'b', false),
        };
      },
      { wrapper: ({ children }) => <Root defaultValue="a">{children}</Root> }
    );
    const { select } = result.current;

    await act(() => {
      select('b');
      select('c');
    });
    expect(result.current.mode).toBeNull();

    await act(() => select('b'));
    expect(result.current.mode).toBe('visible');
    await act(() => select('c'));
    expect(result.current.mode).toBe('hidden');
  });

  it('reuses the root snapshot until the selected value changes', async () => {
    const { result, rerender } = await renderHook(() => useRootContext(), {
      wrapper: ({ children }) => <Root defaultValue="a">{children}</Root>,
    });
    const root = result.current;

    await rerender(undefined);
    expect(result.current).toBe(root);

    await act(() => root.onValueChange('b'));
    expect(result.current.value).toBe('b');
  });

  it('wakes only the affected triggers through useTriggerState', async () => {
    const renders = createRenderCounter();
    function Row({ value }: { value: string }) {
      const { isSelected } = useTriggerState(value);
      renders.count(`row-${value}`);
      return (
        <>
          <Trigger value={value} testID={`trigger-${value}`} />
          <Text testID={`state-${value}`}>{isSelected ? 'on' : 'off'}</Text>
        </>
      );
    }
    await render(
      <Root defaultValue="a">
        {['a', 'b', 'c', 'd'].map((value) => (
          <Row key={value} value={value} />
        ))}
      </Root>
    );
    renders.clear();

    await pressByTestId('trigger-c');
    expect(screen.getByTestId('state-a')).toHaveTextContent('off');
    expect(screen.getByTestId('state-c')).toHaveTextContent('on');
    expect(renders.names()).toEqual(['row-a', 'row-c']);
  });
});
