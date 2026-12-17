import { isSignal, signal } from '@heroui-native/signals';
import { countSubscribers } from '@heroui-native/signals/testing';
import {
  createForm,
  field,
  minLength,
  withField,
  type ValidationMode,
} from '../src';

it('keeps invalid lazy and stable across validation and reset', () => {
  const check = jest.fn(minLength(2));
  const form = createForm({ first: '', second: '' }).validate({ first: check });
  expect('visibleError' in form.first).toBe(false);
  const invalid = form.first.invalid;
  expect(isSignal(invalid)).toBe(true);
  expect(form.second.invalid).not.toBe(invalid);
  expect(check).not.toHaveBeenCalled();
  expect(countSubscribers(form.first.error)).toBe(0);
  expect(form.validate()).toBe(false);
  expect(form.first.error.get()).toBeDefined();
  expect(invalid.get()).toBe(true);
  expect(countSubscribers(form.first.error)).toBe(0);
  expect(check).toHaveBeenCalledTimes(1);
  form.reset();
  expect(form.first.invalid).toBe(invalid);
  expect(invalid.get()).toBe(false);
  expect(check).toHaveBeenCalledTimes(1);
});

it('suppresses message-only changes and releases validation dependencies', () => {
  const validate = jest.fn((text: string) =>
    text === 'ok' ? undefined : text
  );
  const item = field('', validate);
  const updates = jest.fn();
  const sub = item.invalid.subscribe(updates);
  expect(item.invalid.peek()).toBe(false);
  expect(validate).not.toHaveBeenCalled();
  item.blur();
  expect(item.error.get()).toBe('');
  expect(item.invalid.get()).toBe(true);
  item.change('Different message');
  expect(item.error.get()).toBe('Different message');
  item.change('ok');
  expect(updates.mock.calls).toEqual([[true], [false]]);
  expect(countSubscribers(item.error)).toBe(1);
  sub.dispose();
  expect(countSubscribers(item.error)).toBe(0);
  expect(countSubscribers(item)).toBe(0);
});

it('preserves signal extensions and follows the validation mode', () => {
  const mode = signal<ValidationMode>('submit');
  const original = signal('').use(() => ({ label: 'Name' }));
  const item = original.use(withField, minLength(2), mode);
  expect(item).toBe(original);
  expect(item.label).toBe('Name');
  const { invalid } = item;
  item.change('x');
  item.blur();
  expect(invalid.get()).toBe(false);
  expect(item.validate()).toBe(false);
  expect(invalid.get()).toBe(true);
  item.clearValidation();
  expect(invalid.get()).toBe(false);
  mode.set('change');
  expect(invalid.get()).toBe(true);
});

it('rejects conflicting field members before modifying an existing signal', () => {
  const mode = signal<ValidationMode>('blur');
  const original = signal('').use(() => ({ reset: jest.fn() }));
  expect(() => original.use(withField, minLength(2), mode)).toThrow(
    'Signal extension cannot replace reset'
  );
  expect('dirty' in original).toBe(false);
  expect('invalid' in original).toBe(false);
});
