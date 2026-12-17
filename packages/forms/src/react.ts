import { useState } from 'react';
import {
  createForm,
  type Form,
  type Rules,
  type ValidationMode,
} from './index';

type FormInstance = Form<Record<never, never>>;

/** Keep the result of a pure form factory for this component instance. */
export function useForm<F extends FormInstance>(factory: () => F): F;
/** Create a form once per mount. Defaults, rules and options are initial values. */
export function useForm<S extends Record<string, unknown>>(
  defaults: S,
  rules?: Rules<NoInfer<S>>,
  options?: { validateOn?: ValidationMode }
): Form<S>;
export function useForm<S extends Record<string, unknown>>(
  initial: S | (() => FormInstance),
  rules?: Rules<NoInfer<S>>,
  options?: { validateOn?: ValidationMode }
) {
  const [form] = useState(() =>
    typeof initial === 'function'
      ? initial()
      : createForm(initial, rules, options)
  );
  return form;
}
