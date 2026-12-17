import type { InputBinding } from './input.types';

export type Flags =
  | Pick<InputBinding, 'invalid' | 'disabled' | 'readOnly'>
  | undefined;

// The text itself is the snapshot for an editable bound input.
export type InputView =
  | string
  | undefined
  | {
      text: string;
      invalid: boolean;
      disabled: boolean;
      boundReadOnly: boolean;
    };

export function readView(
  bind: InputBinding,
  flags: Flags,
  previous: InputView
): InputView {
  const text = bind.peek();
  const invalid = flags?.invalid?.peek() ?? false;
  const disabled = flags?.disabled?.peek() ?? false;
  const boundReadOnly = flags?.readOnly?.peek() ?? false;
  if (!invalid && !disabled && !boundReadOnly) return text;
  if (
    typeof previous === 'object' &&
    previous.text === text &&
    previous.invalid === invalid &&
    previous.disabled === disabled &&
    previous.boundReadOnly === boundReadOnly
  )
    return previous;
  return { text, invalid, disabled, boundReadOnly };
}

export class BoundInput {
  private source: InputBinding;
  private flags: Flags;
  private view: InputView;
  private stale: InputView;
  private readonly setView: (next: InputView) => void;

  constructor(source: InputBinding, setView: (next: InputView) => void) {
    this.source = source;
    this.setView = setView;
  }

  peek() {
    return this.source.peek();
  }

  change(next: string) {
    if (this.source.change) this.source.change(next);
    else this.source.set(next);
  }

  sync() {
    const next = readView(this.source, this.flags, this.view);
    if (next === this.view) return false;

    this.view = next;
    this.setView(this.stale === next ? undefined : next);
    return true;
  }

  commit(
    source: InputBinding,
    flags: Flags,
    rendered: InputView,
    snapshot: InputView
  ) {
    this.source = source;
    this.flags = flags;
    this.view = rendered;
    // React can still hold the previous source's snapshot after a switch.
    this.stale = snapshot === rendered ? undefined : snapshot;
    this.sync();
  }
}
