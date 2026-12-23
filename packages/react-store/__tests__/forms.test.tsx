import { createForm } from '@heroui-native/forms';
import { countSubscribers } from '@heroui-native/signals/testing';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { observer } from '../src';

it('only renders a linked error after blur and leaves other inputs alone', async () => {
  const form = createForm(
    { name: 'Ada', email: '', confirm: 'a' },
    {
      confirm: (value, fields) =>
        value === fields.email.get() ? undefined : 'Mismatch',
    }
  );
  let names = 0;
  let errors = 0;
  const Name = observer(function Name() {
    names++;
    return <Text>{form.name.get()}</Text>;
  });
  const ErrorMessage = observer(function ErrorMessage() {
    errors++;
    return (
      <Text>
        {form.confirm.touched.get()
          ? (form.confirm.error.get() ?? 'Valid')
          : 'Untouched'}
      </Text>
    );
  });
  const { unmount } = await render(
    <>
      <Name />
      <ErrorMessage />
    </>
  );
  await act(() => form.email.set('b'));
  expect(errors).toBe(1);
  await act(() => form.confirm.blur());
  expect(screen.getByText('Mismatch')).toBeTruthy();
  await act(() => form.email.set('c'));
  expect(errors).toBe(2);
  await act(() => form.email.set('a'));
  expect(screen.getByText('Valid')).toBeTruthy();
  expect(names).toBe(1);
  expect(errors).toBe(3);
  await unmount();
  expect(countSubscribers(form.email)).toBe(0);
});
