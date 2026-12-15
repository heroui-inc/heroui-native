import { countSubscribers } from '@heroui-native/store-core/testing';
import { act, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { renderModes } from 'test-utils';
import { Root, useStore } from '../../../primitives/tabs';
import { TabsContent } from '../tabs.content';
import { createTabsLayoutStore } from '../tabs.context';
import { TabsPager } from '../tabs.pager';

jest.mock('../../../helpers/internal/hooks', () => ({ useIsRTL: () => false }));
jest.mock('../../../helpers/internal/contexts', () => ({
  useAnimationSettings: () => undefined,
}));
jest.mock('react-native-reanimated', () => ({
  createAnimatedComponent: (component: unknown) => component,
  useEvent: (callback: unknown) => callback,
  useSharedValue: () => ({ set: jest.fn() }),
}));
jest.mock('../../../optional/pager-view', () => ({
  getNativePager: () => {
    const React = jest.requireActual<typeof import('react')>('react');
    const native = { setPage: jest.fn(), setPageWithoutAnimation: jest.fn() };
    return function Pager({
      ref,
      children,
    }: {
      ref: React.Ref<typeof native>;
      children: React.ReactNode;
    }) {
      React.useImperativeHandle(ref, () => native);
      return children;
    };
  },
}));

describe.each(renderModes)('Tabs.Pager, %s', (_mode, renderIn) => {
  it('uses one selection subscription per page and hides retained content from accessibility', async () => {
    let store!: ReturnType<typeof useStore>;
    function Pages() {
      store = useStore();
      return (
        <TabsPager renderPlaceholder={(key) => <Text>Loading {key}</Text>}>
          <TabsContent value="a" testID="panel-a">
            <Text>First</Text>
          </TabsContent>
          <TabsContent value="b">
            <Text>Second</Text>
          </TabsContent>
        </TabsPager>
      );
    }

    const layout = createTabsLayoutStore();
    const { unmount } = await renderIn(
      <Root defaultValue="a" extra={{ variant: 'primary', layout }}>
        <Pages />
      </Root>
    );
    const subscriptions = () =>
      ['a', 'b'].map((key) => countSubscribers(store.selected.at(key)));
    expect(subscriptions()).toEqual([1, 1]);
    const firstPanel = screen.getByTestId('panel-a');
    expect(firstPanel.props.collapsable).toBe(false);
    expect(screen.getByText('First')).toBeTruthy();
    expect(screen.getByText('Loading b')).toBeTruthy();

    await act(() => store.setValue('b'));
    const hiddenPanel = screen.getByTestId('panel-a', {
      includeHiddenElements: true,
    });
    expect(hiddenPanel).toBe(firstPanel);
    expect(hiddenPanel.props.collapsable).toBe(false);
    expect(screen.queryByText('First')).toBeNull();
    expect(
      screen.getByText('First', { includeHiddenElements: true })
    ).toBeTruthy();
    expect(screen.getByText('Second')).toBeTruthy();
    expect(subscriptions()).toEqual([1, 1]);

    await unmount();
    expect(subscriptions()).toEqual([0, 0]);
    expect(countSubscribers(store.value)).toBe(0);
    expect(layout.strip.peek().pager).toBeUndefined();
  });
});
