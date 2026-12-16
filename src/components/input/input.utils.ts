import type { Source } from '@heroui-native/store-core';
import type { InputSubscribeOptions } from './input.types';

export function createInputMethods(accepted: Source<string>) {
  return {
    getValue: () => accepted.peek(),
    subscribe({ callback, signal: abortSignal }: InputSubscribeOptions) {
      if (abortSignal?.aborted) return () => {};

      let previous = accepted.peek();
      const subscription = accepted.subscribe((next) => {
        const before = previous;
        previous = next;
        callback(next, before);
      });

      const stop = () => {
        abortSignal?.removeEventListener('abort', stop);
        subscription.dispose();
      };
      abortSignal?.addEventListener('abort', stop);
      return stop;
    },
  };
}
