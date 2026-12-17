import { createForm, email, field, minLength, required } from '../src';

it('marks required fields before blur and checks rules in order on submit', () => {
  const profile = createForm({
    email: '',
    username: '',
    password: '',
    company: '',
  }).validate({
    email: [required(), email()],
    username: [required(), minLength(3)],
    password: [required(), minLength(8)],
    company: required('Enter your company'),
  });

  const save = jest.fn();
  expect(profile.email.required.get()).toBe(true);
  expect(profile.username.required.get()).toBe(true);
  expect(profile.password.required.get()).toBe(true);
  expect(profile.company.required.get()).toBe(true);
  expect(profile.email.error.get()).toBeUndefined();

  expect(profile.submit(save)).toBe(false);
  expect(profile.email.error.get()).toBe('This field is required');
  expect(profile.username.error.get()).toBe('This field is required');
  expect(profile.password.error.get()).toBe('This field is required');
  expect(profile.company.error.get()).toBe('Enter your company');

  profile.email.change('ada');
  profile.username.change('ad');
  profile.password.change('short');
  expect(profile.email.error.get()).toBe('Enter a valid email address');
  expect(profile.username.error.get()).toBe('Enter at least 3 characters');
  expect(profile.password.error.get()).toBe('Enter at least 8 characters');
  expect(save).not.toHaveBeenCalled();

  profile.email.change('ada@example.org');
  profile.username.change('ada');
  profile.password.change('long enough');
  profile.company.change('Acme');
  expect(profile.submit(save)).toBe(true);
  expect(save).toHaveBeenCalledTimes(1);
});

it('updates the existing signal only when the required rule changes', () => {
  const form = createForm({ name: '', alias: '' });
  const flag = form.name.required;
  const notify = jest.fn();
  const sub = flag.subscribe(notify);
  const check = jest.fn(() => undefined);
  form.validate({ name: [check, required()] });
  expect(check).not.toHaveBeenCalled();
  expect(flag.get()).toBe(true);
  form.validate({ alias: email() });
  expect(form.alias.required.get()).toBe(false);
  form.validate({ name: required('Missing') });
  form.reset();
  expect(flag.get()).toBe(true);
  form.validate({ name: minLength(2) });
  expect(form.name.required).toBe(flag);
  expect(flag.get()).toBe(false);
  expect(notify.mock.calls).toEqual([[true], [false]]);
  sub.dispose();
});

it('keeps required signals lazy for initial rules and unattached fields', () => {
  const form = createForm({ name: '', alias: '' }, { name: required() });
  const descriptor = () =>
    Object.getOwnPropertyDescriptor(form.name, 'required');
  expect(descriptor()?.get).toBeDefined();
  form.validate({ name: undefined });
  expect(descriptor()?.get).toBeDefined();
  expect(form.name.required.get()).toBe(false);

  const standalone = field('', required());
  expect(standalone.required.get()).toBe(true);
  expect(standalone.validate()).toBe(false);

  const initial = createForm({ name: '' }, { name: required() });
  expect(initial.name.required.get()).toBe(true);
  initial.name.required.set(false);
  expect(initial.validate()).toBe(false);
});

it('checks missing and empty text without changing the supplied value', () => {
  const check = required('Missing');
  expect(check(null)).toBe('Missing');
  expect(check(undefined)).toBe('Missing');
  expect(check('')).toBe('Missing');
  expect(check(' ')).toBeUndefined();
});
