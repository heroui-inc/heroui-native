import type { TextInputRef } from 'nitro-ui-renderer';
import { createRef, useState } from 'react';
import {
  Description,
  FieldError,
  Input,
  InputGroup,
  InputOTP,
  Label,
  REGEXP_ONLY_DIGITS,
  SearchField,
  Surface,
  Text,
  TextArea,
  TextField,
  type InputGroupProps,
  type InputOTPRef,
  type InputOTPRootProps,
} from './setup/components';
import { act, box, render, screen, themeColor, userEvent } from './setup/render';

describe('TextField', () => {
  const Example = (props: { isInvalid?: boolean; isRequired?: boolean; isDisabled?: boolean }) => (
    <TextField {...props}>
      <Label>Email</Label>
      <Input placeholder="you@example.com" />
      <Description hideOnInvalid>Work address</Description>
      <FieldError>Enter a valid email</FieldError>
    </TextField>
  );

  test('shows its error instead of the description while invalid', async () => {
    await render(<Example />);
    expect(screen.queryByText('Enter a valid email')).toBeNull();
    expect(screen.getByText('Work address')).toBeInTheViewTree();

    await screen.rerender(<Example isInvalid />);
    expect(screen.getByText('Enter a valid email')).toBeInTheViewTree();
    expect(screen.queryByText('Work address')).toBeNull();
  });

  test('marks its label as required', async () => {
    await render(<Example />);
    expect(screen.queryByText('*')).toBeNull();

    await screen.rerender(<Example isRequired />);
    expect(screen.getByText('*')).toBeInTheViewTree();
  });

  test('makes its input read-only while disabled', async () => {
    await render(<Example isDisabled />);

    expect(screen.getByPlaceholderText('you@example.com')).toHaveProp('readOnly', true);
  });
});

test.each([
  ['Input', Input],
  ['TextArea', TextArea],
] as const)('%s reports typed text', async (_name, Field) => {
  const onTextChanged = vi.fn();
  await render(<Field placeholder="Name" onTextChanged={(change) => onTextChanged(change.text)} />);

  await userEvent.type(screen.getByPlaceholderText('Name'), 'Ada');

  expect(onTextChanged).toHaveBeenLastCalledWith('Ada');
  expect(screen.getByPlaceholderText('Name')).toHaveDisplayValue('Ada');
});

describe('Input', () => {
  const field = () => screen.getByPlaceholderText('Name').parent!;

  test('reports focus and shows it on the border', async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const ref = createRef<TextInputRef>();
    await render(<Input ref={ref} placeholder="Name" onFocus={onFocus} onBlur={onBlur} />);
    const idle = field().props.style.borderColor;

    await act(() => ref.current!.focus());
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(field().props.style.borderColor).not.toBe(idle);

    await act(() => ref.current!.blur());
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(field().props.style.borderColor).toBe(idle);
  });

  test('drops its shadow on a Surface, unless it is primary', async () => {
    await render(<Input placeholder="Name" />);
    expect(field().props.style.boxShadow).toBeDefined();

    await screen.rerender(
      <Surface>
        <Input placeholder="Name" />
      </Surface>
    );
    expect(field().props.style.boxShadow).toBeUndefined();

    await screen.rerender(
      <Surface>
        <Input variant="primary" placeholder="Name" />
      </Surface>
    );
    expect(field().props.style.boxShadow).toBeDefined();
  });

  test('takes no touches while disabled', async () => {
    await render(<Input isDisabled placeholder="Name" />);

    expect(screen.getByPlaceholderText('Name')).toHaveProp('readOnly', true);
    expect(screen.getByPlaceholderText('Name')).toHaveProp('isUserInteractionEnabled', false);
  });

  test('is a single line, and TextArea is multiline', async () => {
    await render(
      <>
        <Input placeholder="one" />
        <TextArea placeholder="many" />
      </>
    );

    expect(screen.getByPlaceholderText('one').props.multiline).not.toBe(true);
    expect(screen.getByPlaceholderText('many')).toHaveProp('multiline', true);
  });
});

describe('Label, Description and FieldError', () => {
  test('Label.Text follows its label', async () => {
    await render(
      <Label isRequired isInvalid>
        <Label.Text>Email</Label.Text>
      </Label>
    );

    expect(screen.getByText('*')).toHaveProp('color', themeColor('danger'));
    expect(screen.getByText('Email')).toHaveProp('color', themeColor('danger'));
  });

  test('Description stays while invalid without hideOnInvalid', async () => {
    await render(<Description isInvalid>Help</Description>);

    expect(screen.getByText('Help')).toBeInTheViewTree();
  });

  test('FieldError takes custom content', async () => {
    await render(
      <FieldError isInvalid>
        <Text>Custom</Text>
      </FieldError>
    );
    expect(screen.getByText('Custom')).toBeInTheViewTree();

    await screen.rerender(<FieldError isInvalid>Message</FieldError>);
    expect(screen.getByText('Message')).toHaveProp('color', themeColor('danger'));
  });
});

describe('InputGroup', () => {
  const Example = ({ hasSuffix = true, ...props }: InputGroupProps & { hasSuffix?: boolean }) => (
    <InputGroup {...props}>
      <InputGroup.Prefix isDecorative layout={{ width: 30 }}>
        <Text>$</Text>
      </InputGroup.Prefix>
      <InputGroup.Input placeholder="0" />
      {hasSuffix && (
        <InputGroup.Suffix layout={{ width: 50 }}>
          <Text>USD</Text>
        </InputGroup.Suffix>
      )}
    </InputGroup>
  );
  const input = () => screen.getByPlaceholderText('0');

  test('pads its input by the width of its affixes', async () => {
    await render(<Example />);
    expect(input().parent).toHaveLayout({ paddingLeft: 30, paddingRight: 50 });

    await screen.rerender(<Example hasSuffix={false} />);
    expect(input().parent).toHaveLayout({ paddingLeft: 30 });
    expect(input().parent!.props.layout.paddingRight).toBeUndefined();
  });

  test('draws its affixes over the input', async () => {
    await render(<Example />);

    expect(box('$').parent!.children).toEqual([input().parent, box('$'), box('USD')]);
    expect(box('$')).toHaveLayout({ left: 0 });
    expect(box('USD')).toHaveLayout({ right: 0 });
  });

  test('a decorative affix lets touches through to the input', async () => {
    await render(<Example />);

    expect(box('$')).toHaveProp('isUserInteractionEnabled', false);
    expect(box('USD')).toHaveProp('isUserInteractionEnabled', true);
  });

  test.each([
    ['its own prop', <Example isDisabled />],
    [
      'its TextField',
      <TextField isDisabled>
        <Example />
      </TextField>,
    ],
  ])('is disabled by %s', async (_name, element) => {
    await render(element);

    expect(input()).toHaveProp('readOnly', true);
    expect(box('USD')).toHaveProp('isUserInteractionEnabled', false);
  });

  test('reports typed text', async () => {
    const onTextChanged = vi.fn();
    await render(
      <InputGroup>
        <InputGroup.Input placeholder="0" onTextChanged={(change) => onTextChanged(change.text)} />
      </InputGroup>
    );

    await userEvent.type(input(), '42');

    expect(onTextChanged).toHaveBeenLastCalledWith('42');
  });
});

describe('SearchField', () => {
  function Example({ onChange }: { onChange?: (value: string) => void }) {
    const [value, setValue] = useState('');

    return (
      <SearchField
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange?.(next);
        }}
      >
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input />
          <SearchField.ClearButton>
            <Text>Clear</Text>
          </SearchField.ClearButton>
        </SearchField.Group>
      </SearchField>
    );
  }

  test('shows the clear button only with a query, and clears it', async () => {
    const onChange = vi.fn();
    await render(<Example onChange={onChange} />);
    expect(screen.queryByText('Clear')).toBeNull();

    await userEvent.type(screen.getByPlaceholderText('Search...'), 'shoes');
    expect(onChange).toHaveBeenLastCalledWith('shoes');

    await userEvent.tap(screen.getByText('Clear'));
    expect(onChange).toHaveBeenLastCalledWith('');
    expect(screen.getByPlaceholderText('Search...')).toHaveDisplayValue('');
    expect(screen.queryByText('Clear')).toBeNull();
  });

  test('keeps the input before the icons, so they draw over it', async () => {
    await render(<Example />);

    const group = screen.getByPlaceholderText('Search...').parent!.parent!;

    expect(group.children[0]).toBe(screen.getByPlaceholderText('Search...').parent);
  });
});

describe('InputOTP', () => {
  const Example = (props: Partial<InputOTPRootProps>) => (
    <InputOTP maxLength={4} textInputProps={{ placeholder: 'code' }} {...props}>
      <InputOTP.Group>
        {({ slots, value }) => (
          <>
            <Text>{`value: ${value}`}</Text>
            {slots.map((slot) => (
              <InputOTP.Slot key={slot.index} index={slot.index} />
            ))}
          </>
        )}
      </InputOTP.Group>
    </InputOTP>
  );
  const type = (text: string) => userEvent.type(screen.getByPlaceholderText('code'), text);

  test('fills its slots and completes once', async () => {
    const onChange = vi.fn();
    const onComplete = vi.fn();
    await render(<Example onChange={onChange} onComplete={onComplete} />);

    await type('1234');

    expect(['1', '2', '3', '4'].map((char) => screen.queryByText(char) !== null)).toEqual([true, true, true, true]);
    expect(onChange).toHaveBeenLastCalledWith('1234');
    expect(onComplete.mock.calls).toEqual([['1234']]);
  });

  test('ignores characters over its length', async () => {
    await render(<Example />);

    await type('12345');

    expect(screen.getByText('value: 1234')).toBeInTheViewTree();
  });

  test('rejects characters outside its pattern', async () => {
    await render(<Example pattern={REGEXP_ONLY_DIGITS} />);

    await type('1a2');

    expect(screen.getByText('value: 12')).toBeInTheViewTree();
  });

  test('shows placeholder characters in empty slots', async () => {
    await render(<Example placeholder="wxyz" defaultValue="1" />);

    expect(screen.queryByText('w')).toBeNull();
    expect(screen.getByText('x')).toBeInTheViewTree();
  });

  test('sets and clears its value through the ref', async () => {
    const ref = createRef<InputOTPRef>();
    const onComplete = vi.fn();
    await render(<Example ref={ref} onComplete={onComplete} />);

    await act(() => ref.current!.setValue('9876'));
    expect(screen.getByText('value: 9876')).toBeInTheViewTree();
    expect(onComplete).toHaveBeenCalledWith('9876');

    await act(() => ref.current!.clear());
    expect(screen.getByText('value:')).toBeInTheViewTree();
  });

  test('moves its caret with the value, only while focused', async () => {
    const ref = createRef<InputOTPRef>();
    const onFocus = vi.fn();
    await render(
      <InputOTP ref={ref} maxLength={2} onFocus={onFocus}>
        <InputOTP.Group>
          {({ slots }) =>
            slots.map((slot) => (
              <Text key={slot.index}>{`${slot.index} ${slot.isCaretVisible ? 'caret' : 'idle'}`}</Text>
            ))
          }
        </InputOTP.Group>
      </InputOTP>
    );
    expect(screen.queryByText('0 caret')).toBeNull();

    await act(() => ref.current!.focus());
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(screen.getByText('0 caret')).toBeInTheViewTree();

    await act(() => ref.current!.setValue('1'));
    expect(screen.getByText('1 caret')).toBeInTheViewTree();

    await act(() => ref.current!.blur());
    expect(screen.queryByText('1 caret')).toBeNull();
  });

  test('builds a slot from its parts', async () => {
    const ref = createRef<InputOTPRef>();
    await render(
      <InputOTP ref={ref} maxLength={2} placeholder="ab" placeholderTextColor="red" defaultValue="1">
        {[0, 1].map((index) => (
          <InputOTP.Slot
            key={index}
            index={index}
            background={
              <InputOTP.SlotBackground>
                <Text>{`background ${index}`}</Text>
              </InputOTP.SlotBackground>
            }
          >
            <InputOTP.SlotPlaceholder />
            <InputOTP.SlotValue className="text-danger" />
            <InputOTP.SlotCaret className="bg-danger" />
          </InputOTP.Slot>
        ))}
        <InputOTP.Separator className="bg-success" />
      </InputOTP>
    );
    const isDrawn = (color: string) =>
      screen.container.queryAll((view) => view.props.style?.background === themeColor(color)).length === 1;

    expect(screen.getByText('1')).toHaveProp('color', themeColor('danger'));
    expect(screen.getByText('b')).toHaveProp('color', 'red');
    expect(screen.queryByText('a')).toBeNull();
    expect(screen.getByText('background 1')).toBeInTheViewTree();
    expect(isDrawn('success')).toBe(true);
    expect(isDrawn('danger')).toBe(false);

    await act(() => ref.current!.focus());
    expect(isDrawn('danger')).toBe(true);
  });

  test('extracts the code from pasted text', async () => {
    const ref = createRef<InputOTPRef>();
    await render(<Example ref={ref} pasteTransformer={(pasted) => pasted.replace(/\D/g, '')} />);

    await act(() => ref.current!.setValue('Code: 12-34'));

    expect(screen.getByText('value: 1234')).toBeInTheViewTree();
  });

  test('rejects a slot outside its length', async () => {
    await expect(
      render(
        <InputOTP maxLength={2}>
          <InputOTP.Slot index={2} />
        </InputOTP>
      )
    ).rejects.toThrow('out of range');
  });

  test('is read-only while disabled', async () => {
    await render(<Example isDisabled />);

    expect(screen.getByPlaceholderText('code')).toHaveProp('readOnly', true);
  });
});
