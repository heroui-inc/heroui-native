/**
 * The styled Accordion's item hook returns plain values; the store settings
 * its parts read stay internal. React-only, so Jest loads it without the
 * styled components.
 */
import { render } from '@testing-library/react-native';
import { createRef, useState } from 'react';
import { Text } from 'react-native';
import { createRenderCounter, pressByTestId, renderModes } from 'test-utils';
import {
  Content,
  Header,
  Item,
  Root,
  Trigger,
} from '../../../primitives/accordion';
import { useAccordionItem, useAccordionSubscription } from '../accordion.hooks';
import type {
  AccordionItemContextValue,
  AccordionRootRef,
  AccordionStyleConfig,
  AccordionSubscribeOptions,
} from '../accordion.types';

const extra: AccordionStyleConfig = {
  variant: 'surface',
  layoutTransition: undefined,
  hideSeparator: false,
  separatorClassName: '',
  separatorStyle: undefined,
};

type Results = Record<string, AccordionItemContextValue>;

describe('useAccordionSubscription', () => {
  describe.each(renderModes)('%s', (_mode, renderIn) => {
    it.each(['uncontrolled', 'controlled'])(
      'reports %s changes without re-rendering the analytics listener',
      async (mode) => {
        const ref = createRef<AccordionRootRef>();
        const renders = createRenderCounter();
        const track = jest.fn();

        function FaqItems() {
          const [value, setValue] = useState<string[]>([]);
          const selection =
            mode === 'controlled'
              ? { value, onValueChange: setValue }
              : { defaultValue: [] };

          return (
            <Root ref={ref} selectionMode="multiple" {...selection}>
              <Item value="shipping">
                <Trigger testID="shipping" />
              </Item>
            </Root>
          );
        }

        function Analytics() {
          renders.count('analytics');
          useAccordionSubscription(ref, { callback: track });

          return <FaqItems />;
        }

        await renderIn(<Analytics />);
        renders.clear();

        await pressByTestId('shipping');
        await pressByTestId('shipping');

        expect(track.mock.calls).toEqual([
          [['shipping'], []],
          [[], ['shipping']],
        ]);
        expect(renders.get('analytics')).toBe(0);
      }
    );
  });

  it('uses the latest callback without resubscribing or reporting rejected changes', async () => {
    const ref = createRef<AccordionRootRef>();
    const first = jest.fn();
    const second = jest.fn();
    const request = jest.fn();

    function Listener({ callback }: AccordionSubscribeOptions) {
      useAccordionSubscription(ref, { callback });
      return null;
    }

    const tree = (
      value: string,
      callback?: AccordionSubscribeOptions['callback']
    ) => (
      <Root
        ref={ref}
        selectionMode="single"
        value={value}
        onValueChange={request}
      >
        <Item value="b">
          <Trigger testID="b" />
        </Item>
        {callback && <Listener callback={callback} />}
      </Root>
    );

    const { rerender } = await render(tree('a'));
    const subscribe = jest.spyOn(ref.current!, 'subscribe');

    await rerender(tree('a', first));
    await pressByTestId('b');
    expect(request).toHaveBeenCalledWith('b');
    expect(first).not.toHaveBeenCalled();

    await rerender(tree('b', second));
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(second.mock.calls).toEqual([['b', 'a']]);
  });

  it('replaces an aborted subscription when the signal changes and cleans up on unmount', async () => {
    const ref = createRef<AccordionRootRef>();
    const callback = jest.fn();
    function Listener({ signal }: { signal: AbortSignal }) {
      useAccordionSubscription(ref, { callback, signal });
      return null;
    }
    const tree = (signal?: AbortSignal) => (
      <Root ref={ref} selectionMode="multiple" defaultValue={['a']}>
        <Item value="b">
          <Trigger testID="b" />
        </Item>
        {signal && <Listener signal={signal} />}
      </Root>
    );
    const first = new AbortController();
    const second = new AbortController();
    const { rerender } = await render(tree(first.signal));

    first.abort();
    await pressByTestId('b');
    expect(callback).not.toHaveBeenCalled();

    await rerender(tree(second.signal));
    await pressByTestId('b');
    expect(callback).toHaveBeenCalledWith(['a'], ['a', 'b']);

    await rerender(tree());
    await pressByTestId('b');
    expect(callback).toHaveBeenCalledTimes(1);
  });
});

function Probe({ results }: { results: Results }) {
  const state = useAccordionItem();
  results[state.value] = state;
  return <Text>{state.value}</Text>;
}

function Faq({ results }: { results: Results }) {
  return (
    <Root defaultValue="a" extra={extra}>
      {['a', 'b'].map((value) => (
        <Item key={value} value={value} isDisabled={value === 'b'}>
          <Header>
            <Trigger testID={`trigger-${value}`}>
              <Probe results={results} />
            </Trigger>
          </Header>
          <Content>
            <Text>{value} details</Text>
          </Content>
        </Item>
      ))}
    </Root>
  );
}

describe('useAccordionItem', () => {
  it('returns the item state as plain values, without the store', async () => {
    const results: Results = {};
    await render(<Faq results={results} />);

    expect(results.a).toEqual({
      value: 'a',
      nativeID: expect.any(String),
      isExpanded: true,
      isDisabled: false,
      variant: 'surface',
    });
    expect(results.b).toMatchObject({ isExpanded: false, isDisabled: true });
  });

  it('follows the expanded state', async () => {
    const results: Results = {};
    await render(<Faq results={results} />);

    await pressByTestId('trigger-a');

    expect(results.a!.isExpanded).toBe(false);
  });
});
