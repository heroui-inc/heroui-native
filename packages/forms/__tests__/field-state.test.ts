import { countSubscribers } from '@heroui-native/signals/testing';
import { z } from 'zod';
import { createForm, field, minLength, schema } from '../src';

it('keeps optional state per field and preserves configuration across reset', () => {
  const form = createForm({ name: '', alias: '' }).validate({
    name: minLength(2),
  });
  const { name, alias } = form;
  expect(form.isDirty.get()).toBe(false);
  expect(form.isValid.get()).toBe(true);
  expect(name.valid.get()).toBe(true);
  expect(name.pending.get()).toBe(false);
  name.required.set(true);
  name.readOnly.set(true);
  name.disabled.set(true);
  name.focused.set(true);
  expect(alias.required.get()).toBe(false);
  expect(alias.disabled.get()).toBe(false);
  expect(alias.readOnly.get()).toBe(false);
  expect(form.validate()).toBe(false);
  expect(name.focused.get()).toBe(true);
  expect(name.valid.get()).toBe(false);
  expect(form.isValid.get()).toBe(false);
  name.blur();
  expect(name.focused.get()).toBe(false);
  name.set('Ada');
  expect(form.isDirty.get()).toBe(true);
  expect(form.isValid.get()).toBe(true);
  alias.change('other');
  name.set('');
  expect(form.isDirty.get()).toBe(true);
  form.reset();
  expect(name.required.get()).toBe(true);
  expect(name.disabled.get()).toBe(true);
  expect(name.readOnly.get()).toBe(true);
  expect(name.touched.get()).toBe(false);
  expect(form.isValid.get()).toBe(true);
  expect(form.isDirty.get()).toBe(false);
  expect(field('').pending.get()).toBe(false);
});

it('observes aggregates only on demand and releases them', () => {
  const form = createForm({ name: '', other: '' });
  const notify = jest.fn();
  const sub = form.isDirty.subscribe(notify);
  form.name.change('changed');
  form.other.change('other');
  form.name.reset();
  form.other.reset();
  expect(notify.mock.calls).toEqual([[true], [false]]);
  sub.dispose();
  expect(countSubscribers(form.name)).toBe(0);
  expect(countSubscribers(form.other)).toBe(0);
});

it('tracks async rules and rejects obsolete results after an edit or reset', async () => {
  const form = createForm({ name: 'Ada', other: '' });
  const gate = Promise.withResolvers<string>();
  const save = jest.fn();
  const attempt = form.submitAsync(save, { name: () => gate.promise });
  expect(form.name.validating.get()).toBe(true);
  expect(form.other.validating.get()).toBe(false);
  expect(form.isSubmitting.get()).toBe(true);
  expect(await form.submitAsync(save)).toBe(false);
  expect(form.submitCount.get()).toBe(1);
  expect(form.name.pending.get()).toBe(true);
  expect(form.isValid.get()).toBe(false);
  form.other.change('updated');
  expect(form.name.pending.get()).toBe(false);
  expect(form.isSubmitting.get()).toBe(false);
  gate.resolve('Old error');
  expect(await attempt).toBe(false);
  expect(save).not.toHaveBeenCalled();
  expect(form.issues.get()).toEqual([]);
  const late = form.validateAsync({ name: async () => 'Too late' });
  form.reset();
  expect(await late).toBe(false);
  expect(form.name.error.get()).toBeUndefined();
  expect(countSubscribers(form.name)).toBe(0);
  expect(countSubscribers(form.other)).toBe(0);
});

it('publishes only the latest check and passes the input snapshot to async rules', async () => {
  const form = createForm({ name: 'Ada', other: 'Ada' });
  const stale = form.validateAsync({ name: async () => 'stale' });
  const current = form.validateAsync({
    name: async (value, data) => (value === data.other ? 'Taken' : undefined),
  });
  expect(await stale).toBe(false);
  expect(await current).toBe(false);
  expect(form.name.validating.get()).toBe(false);
  expect(form.name.error.get()).toBe('Taken');
  expect(form.name.invalid.get()).toBe(true);
  expect(form.isValid.get()).toBe(false);
  form.name.change('Grace');
  expect(form.name.invalid.get()).toBe(false);
  expect(form.isValid.get()).toBe(true);
});

it('awaits asynchronous object schemas, checks root issues and delivers parsed values', async () => {
  const form = createForm({ count: '0' }).use(
    schema,
    z
      .object({ count: z.string() })
      .refine(async (row) => Number(row.count) > 0, 'Positive only')
      .transform((row) => Number(row.count))
  );
  const invalid = form.validateAsync();
  expect(form.count.validating.get()).toBe(true);
  expect(await invalid).toBe(false);
  expect(form.isValid.get()).toBe(false);
  expect(form.issues.get()[0]?.message).toBe('Positive only');
  form.count.change('2');
  expect(
    await form.submitAsync(async (value) => {
      expect(value.toFixed(1)).toBe('2.0');
      expect(form.isSubmitting.get()).toBe(true);
      expect(form.count.pending.get()).toBe(true);
      expect(form.count.validating.get()).toBe(false);
    })
  ).toBe(true);
  expect(form.isSubmitting.get()).toBe(false);
  expect(form.count.pending.get()).toBe(false);
});

it('cleans up failures, duplicate submissions and reset during submission', async () => {
  const form = createForm({ name: 'Ada' });
  const fail = new Error('network');
  const reject = async () => {
    throw fail;
  };
  await expect(form.validateAsync({ name: reject })).rejects.toBe(fail);
  expect(form.name.pending.get()).toBe(false);
  expect(countSubscribers(form.name)).toBe(0);
  await expect(form.submit(reject)).rejects.toBe(fail);
  expect(form.isSubmitting.get()).toBe(false);
  expect(() =>
    form.submit(() => {
      throw fail;
    })
  ).toThrow(fail);
  expect(form.isSubmitting.get()).toBe(false);
  const gate = Promise.withResolvers<void>();
  const first = form.submit(() => gate.promise);
  expect(form.isSubmitting.get()).toBe(true);
  expect(form.submit(jest.fn())).toBe(false);
  form.reset();
  expect(form.isSubmitting.get()).toBe(false);
  const next = Promise.withResolvers<void>();
  const second = form.submit(() => next.promise);
  gate.resolve();
  await first;
  expect(form.isSubmitting.get()).toBe(true);
  next.resolve();
  await second;
  expect(form.isSubmitting.get()).toBe(false);
  expect(form.submitCount.get()).toBe(1);
});

it('releases pending state after invalid async submission and rejected saves', async () => {
  const form = createForm({ name: 'Ada' });
  const save = jest.fn();
  expect(
    await form.submitAsync(save, { name: async () => 'Unavailable' })
  ).toBe(false);
  expect(save).not.toHaveBeenCalled();
  expect(form.isSubmitting.get()).toBe(false);
  expect(form.name.pending.get()).toBe(false);
  form.name.change('Grace');
  const fail = new Error('offline');
  await expect(
    form.submitAsync(async () => {
      throw fail;
    })
  ).rejects.toBe(fail);
  expect(form.isSubmitting.get()).toBe(false);
  expect(form.name.pending.get()).toBe(false);
  expect(countSubscribers(form.name)).toBe(0);
});
