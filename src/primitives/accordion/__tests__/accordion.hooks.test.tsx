import { render, renderHook, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { createRenderCounter, pressByTestId } from 'test-utils';
import { Item, Root, Trigger } from '../accordion';
import { useItemState, useRootContext } from '../accordion.hooks';

describe('Accordion primitive hooks', () => {
  it('reuses root and item snapshots across unrelated renders', async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: string }) => ({
        root: useRootContext(),
        item: useItemState(value),
      }),
      {
        initialProps: { value: 'a' },
        wrapper: ({ children }) => <Root defaultValue="a">{children}</Root>,
      }
    );
    const { root, item } = result.current;

    await rerender({ value: 'a' });
    expect(result.current.root).toBe(root);
    expect(result.current.item).toBe(item);

    await rerender({ value: 'b' });
    expect(result.current.item.isExpanded).toBe(false);
    expect(result.current.root).toBe(root);
  });

  it('wakes only the affected items through useItemState', async () => {
    const renders = createRenderCounter();
    function Row({ value }: { value: string }) {
      const { isExpanded } = useItemState(value);
      renders.count(`row-${value}`);
      return (
        <Item value={value}>
          <Trigger testID={`trigger-${value}`} />
          <Text testID={`state-${value}`}>
            {isExpanded ? 'open' : 'closed'}
          </Text>
        </Item>
      );
    }
    await render(
      <Root selectionMode="multiple">
        {['a', 'b', 'c', 'd'].map((value) => (
          <Row key={value} value={value} />
        ))}
      </Root>
    );
    renders.clear();

    await pressByTestId('trigger-c');
    expect(screen.getByTestId('state-c')).toHaveTextContent('open');
    expect(renders.names()).toEqual(['row-c']);
  });
});
