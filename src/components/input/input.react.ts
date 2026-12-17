/** React controls accepted text when value is defined, including the empty string. */
export class ReactInput {
  private text: string;
  private controlled: boolean;

  constructor(value?: string, defaultValue = '') {
    this.controlled = value !== undefined;
    this.text = value ?? defaultValue;
  }

  peek() {
    return this.text;
  }

  change(next: string, publish: (text: string) => void) {
    if (this.controlled) return;

    this.text = next;
    publish(next);
  }

  /** Releasing a controlled value clears native text exactly once. */
  commit(value: string | undefined) {
    const released = this.controlled && value === undefined;
    this.controlled = value !== undefined;

    if (released) this.text = '';
    else if (value !== undefined) this.text = value;

    return released;
  }
}
