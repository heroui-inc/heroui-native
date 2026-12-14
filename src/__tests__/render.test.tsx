/**
 * Contract of the `render` prop: the hosts in `primitives/render` that a
 * part switches to when it gets one.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { RenderState, ViewRef } from '../helpers/internal/types';
import { toDataAttributes } from '../helpers/internal/utils';
import * as Render from '../primitives/render';
import { getRenderState, mergeProps } from '../primitives/render';

describe('render as an element', () => {
  it('merges the part props into the element and keeps the part children', async () => {
    await render(
      <Render.View
        render={<View testID="target" accessibilityLabel="mine" />}
        nativeID="part"
        accessibilityLabel="part"
      >
        <Text>content</Text>
      </Render.View>
    );

    const target = screen.getByTestId('target');
    expect(target.props.nativeID).toBe('part');
    // Anything but handlers, style and className: the element wins
    expect(target.props.accessibilityLabel).toBe('mine');
    expect(screen.getByText('content')).toBeTruthy();
  });

  it('runs both handlers, the element first', async () => {
    const calls: string[] = [];

    await render(
      <Render.Pressable
        render={
          <Pressable testID="target" onPress={() => calls.push('element')} />
        }
        onPress={() => calls.push('part')}
      />
    );

    fireEvent.press(screen.getByTestId('target'));
    expect(calls).toEqual(['element', 'part']);
  });

  it('combines style and className, the part first', () => {
    const merged = mergeProps(
      { style: { opacity: 1, padding: 4 }, className: 'part' },
      { style: { opacity: 0.5 }, className: 'element' }
    );

    expect(merged.style).toEqual([
      { opacity: 1, padding: 4 },
      { opacity: 0.5 },
    ]);
    expect(merged.className).toBe('part element');
  });

  it('connects the part ref and the element ref', async () => {
    const partRef = createRef<ViewRef>();
    const elementRef = createRef<ViewRef>();

    await render(
      <Render.View ref={partRef} render={<View ref={elementRef} />} />
    );

    expect(partRef.current).not.toBeNull();
    expect(elementRef.current).toBe(partRef.current);
  });
});

describe('render as a function', () => {
  it('gets the props, the ref and the state read from data attributes', async () => {
    const partRef = createRef<ViewRef>();
    let seen: RenderState | undefined;

    await render(
      <Render.View
        ref={partRef}
        render={(props, state) => {
          seen = state;
          return <View {...props} testID="target" />;
        }}
        nativeID="part"
        {...toDataAttributes({ open: true, subMenuOpen: false })}
      >
        <Text>content</Text>
      </Render.View>
    );

    expect(screen.getByTestId('target').props.nativeID).toBe('part');
    expect(screen.getByText('content')).toBeTruthy();
    expect(partRef.current).not.toBeNull();
    expect(seen).toEqual({ isOpen: true, isSubMenuOpen: false });
  });

  it('reads string attributes under their own name', () => {
    expect(getRenderState({ 'data-side': 'top', 'nativeID': 'x' })).toEqual({
      side: 'top',
    });
  });
});

describe('render misuse', () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    warn.mockRestore();
  });

  it('warns when the rendered element never connects the ref', async () => {
    function NoRef(props: { children?: ReactNode }) {
      return <Text>{props.children}</Text>;
    }

    await render(<Render.Text render={() => <NoRef>label</NoRef>} />);

    expect(
      warn.mock.calls.some(([message]) =>
        String(message).includes('did not connect the ref')
      )
    ).toBe(true);
  });
});
