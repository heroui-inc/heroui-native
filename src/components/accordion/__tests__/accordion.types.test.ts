/**
 * Type tests for the Accordion's public API, checked by `yarn typecheck`
 * (the assertions are no-ops at runtime). Imports are type-only, so Jest
 * never loads the styled Accordion (Reanimated, uniwind).
 */
import { expectTypeOf } from 'expect-type';
import type { RefObject } from 'react';
import type { ViewRef } from '../../../helpers/internal/types';
import type {
  AccordionItemContextValue,
  AccordionRenderItemInfo,
  AccordionRootProps,
  AccordionRootRef,
  AccordionSubscribeOptions,
  AccordionValue,
} from '../accordion.types';

type AccordionModule = typeof import('../accordion');
type AccordionComponent = AccordionModule['default'];

type Faq = { id: string; title: string };

/** Never called: holds expressions that are only type-checked. */
function typeOnly(Accordion: AccordionComponent, faqs: Faq[]) {
  Accordion({
    items: faqs,
    renderItem: ({ item, index }) => {
      expectTypeOf(item).toEqualTypeOf<Faq>();
      expectTypeOf(index).toEqualTypeOf<number>();
      return null;
    },
    keyExtractor: (item) => {
      expectTypeOf(item).toEqualTypeOf<Faq>();
      return item.id;
    },
  });

  Accordion({
    items: faqs,
    // @ts-expect-error `item` is a Faq: it has no `missing` field
    renderItem: ({ item }) => (item.missing ? null : null),
  });

  Accordion({
    items: faqs,
    // @ts-expect-error `keyExtractor` must return a string
    keyExtractor: (item) => item,
  });
}

describe('Accordion types', () => {
  it('types the items API from `items`', () => {
    type Props = AccordionRootProps<Faq>;
    expectTypeOf<Props['items']>().toEqualTypeOf<readonly Faq[] | undefined>();
    expectTypeOf<NonNullable<Props['renderItem']>>()
      .parameter(0)
      .toEqualTypeOf<AccordionRenderItemInfo<Faq>>();
    expectTypeOf<NonNullable<Props['keyExtractor']>>().parameters.toEqualTypeOf<
      [Faq, number]
    >();
    expectTypeOf(typeOnly).toBeFunction();
  });

  it('types the ref methods', () => {
    expectTypeOf<
      AccordionRootRef['getValue']
    >().returns.toEqualTypeOf<AccordionValue>();
    expectTypeOf<AccordionRootRef['subscribe']>()
      .parameter(0)
      .toEqualTypeOf<AccordionSubscribeOptions>();
    expectTypeOf<AccordionRootRef['subscribe']>().returns.toEqualTypeOf<
      () => void
    >();
    expectTypeOf<
      AccordionSubscribeOptions['callback']
    >().parameters.toEqualTypeOf<[AccordionValue, AccordionValue]>();
    // The ref is still the native view.
    expectTypeOf<AccordionRootRef>().toHaveProperty('measure');
  });

  it('accepts `ref` as a prop on every part (no forwardRef)', () => {
    type RefOf<C> = C extends (props: infer P) => unknown
      ? P extends { ref?: infer R }
        ? R
        : never
      : never;
    expectTypeOf<RefOf<AccordionComponent['Item']>>().toMatchTypeOf<
      React.Ref<ViewRef> | undefined
    >();
    expectTypeOf<RefOf<AccordionComponent['Trigger']>>().toMatchTypeOf<
      React.Ref<ViewRef> | undefined
    >();
    expectTypeOf<RefOf<AccordionComponent['Content']>>().toMatchTypeOf<
      React.Ref<ViewRef> | undefined
    >();
  });

  it('exposes plain values from the hooks, never the store', () => {
    // Signals and store settings are internal: a new key here (`config`,
    // a signal, a setter) must be a deliberate public API change.
    type UseAccordion = ReturnType<AccordionModule['useAccordion']>;
    type UseAccordionItem = ReturnType<AccordionModule['useAccordionItem']>;

    expectTypeOf<keyof UseAccordion>().toEqualTypeOf<
      | 'selectionMode'
      | 'isDisabled'
      | 'isCollapsible'
      | 'value'
      | 'onValueChange'
    >();
    expectTypeOf<UseAccordionItem>().toEqualTypeOf<AccordionItemContextValue>();
    expectTypeOf<keyof UseAccordionItem>().toEqualTypeOf<
      'value' | 'nativeID' | 'isExpanded' | 'isDisabled' | 'variant'
    >();
    expectTypeOf<keyof AccordionRootRef>().toEqualTypeOf<
      keyof ViewRef | 'getValue' | 'subscribe'
    >();
  });

  it('types useAccordionSubscription', () => {
    expectTypeOf<
      AccordionModule['useAccordionSubscription']
    >().parameters.toEqualTypeOf<
      [RefObject<AccordionRootRef | null>, AccordionSubscribeOptions]
    >();
  });
});
