import { createForm, field } from '../src';

it('tracks only the cross-field reads of a live validator', () => {
  const check = jest.fn();
  const form = createForm(
    { name: '', email: '', confirm: '' },
    {
      confirm: (v, f) => {
        check();
        return !v ? 'Required' : v === f.email.get() ? undefined : 'Mismatch';
      },
    }
  );
  const changes = jest.fn();
  const sub = form.confirm.error.subscribe(changes);
  form.name.set('Ada');
  form.email.set('test@example.org');
  expect(check).toHaveBeenCalledTimes(1);
  form.confirm.set('test@example.org');
  expect(form.confirm.error.get()).toBeUndefined();
  form.email.set('new@example.org');
  expect(form.confirm.error.get()).toBe('Mismatch');
  expect(check).toHaveBeenCalledTimes(3);
  expect(changes.mock.calls).toEqual([[undefined], ['Mismatch']]);
  sub.dispose();
});

it('touches every field and only submits a valid snapshot, then resets', () => {
  const form = createForm(
    { name: '', age: 20 },
    { name: (v) => (v.trim() ? undefined : 'Required') }
  );
  const save = jest.fn();
  expect(form.submit(save)).toBe(false);
  expect(form.age.touched.get()).toBe(true);
  expect(save).not.toHaveBeenCalled();
  form.name.set('Ada');
  expect(form.name.dirty.get()).toBe(true);
  expect(form.submit(save)).toBe(true);
  expect(save.mock.calls).toEqual([[{ name: 'Ada', age: 20 }]]);
  form.reset();
  expect(form.name.get()).toBe('');
  expect(form.name.dirty.get()).toBe(false);
  expect(form.age.touched.get()).toBe(false);
});

it.each(['change', 'blur', 'submit'] as const)(
  'defers validation until %s and revalidates after activation',
  (mode) => {
    const rule = jest.fn((v: string) =>
      v.length < 2 ? 'Too short' : undefined
    );
    const form = createForm({ name: '' }, { name: rule }, { validateOn: mode });
    const changed = jest.fn();
    const sub = form.name.visibleError.subscribe(changed);
    expect(rule).not.toHaveBeenCalled();
    form.name.change('a');
    expect(rule).toHaveBeenCalledTimes(mode === 'change' ? 1 : 0);
    form.name.blur();
    expect(rule).toHaveBeenCalledTimes(mode === 'submit' ? 0 : 1);
    expect(form.validate()).toBe(false);
    expect(form.submitCount.get()).toBe(0);
    expect(form.name.visibleError.get()).toBe('Too short');
    form.name.change('Ada');
    expect(form.name.visibleError.get()).toBeUndefined();
    expect(form.submit(jest.fn())).toBe(true);
    expect(form.submitCount.get()).toBe(1);
    form.name.change('');
    expect(form.name.dirty.get()).toBe(false);
    expect(form.name.visibleError.get()).toBe('Too short');
    form.reset();
    expect(form.name.visibleError.get()).toBeUndefined();
    expect(form.submitCount.get()).toBe(0);
    expect(changed.mock.calls).toEqual([
      ['Too short'],
      [undefined],
      ['Too short'],
      [undefined],
    ]);
    sub.dispose();
  }
);

it('keeps form values when changing validation mode and releases hidden dependencies', () => {
  const validate = jest.fn((value: string) =>
    value === 'correct' ? undefined : 'Mismatch'
  );
  const form = createForm({ text: '' }, { text: validate });
  const sub = form.text.visibleError.subscribe(() => {});
  form.text.change('test');
  expect(form.submit(jest.fn())).toBe(false);
  form.setValidationMode('submit');
  expect(form.text.visibleError.get()).toBeUndefined();
  expect(form.text.get()).toBe('test');
  validate.mockClear();
  form.text.change('next');
  expect(validate).not.toHaveBeenCalled();
  form.setValidationMode('change');
  expect(form.text.visibleError.get()).toBe('Mismatch');
  sub.dispose();
});

it('exposes typed standalone fields with stable handlers', () => {
  const item = field(
    '',
    (text) => (text.length ? undefined : 'Required'),
    'change'
  );
  const { change, reset } = item;
  change('test');
  expect(item.dirty.get()).toBe(true);
  change('');
  expect(item.visibleError.get()).toBe('Required');
  reset();
  expect(item.visibleError.get()).toBeUndefined();
  expect(item.error.get()).toBe('Required');
});

it('batches each first edit after reset and handles updater functions once', () => {
  const item = field(
    'ok',
    (value) => (value ? undefined : 'Required'),
    'change'
  );
  const update = jest.fn(() => '');
  const errors = jest.fn();
  const sub = item.visibleError.subscribe(errors);
  const change = item.change;
  change(update);
  change('ok');
  item.reset();
  change(update);
  expect(update).toHaveBeenCalledTimes(2);
  expect(update.mock.calls).toEqual([['ok'], ['ok']]);
  expect(errors.mock.calls).toEqual([['Required'], [undefined], ['Required']]);
  sub.dispose();
});
