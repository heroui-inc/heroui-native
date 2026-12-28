/**
 * How `toast.promise()` turns its options into toast states and drives a
 * toast through them.
 */
import {
  getPromiseLoadingContent,
  getPromiseSettledContent,
  runToastPromise,
  type ToastPromiseContent,
  type ToastPromiseControls,
} from '../toast-promise';
import { DEFAULT_TOAST_DURATION } from '../toast-store';

const component = () => null as never;
const otherComponent = () => null as never;

/**
 * Lets the handlers of settled promises run
 */
async function flush(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

/**
 * Stand-in for the provider: keeps the shown toasts in a map
 */
function createControls() {
  const shown = new Map<string, ToastPromiseContent>();
  // Key of every shown toast: new for each one, kept when it is replaced
  const keys = new Map<string, string>();
  let counter = 0;
  let keyCounter = 0;

  const controls: ToastPromiseControls & {
    shown: Map<string, ToastPromiseContent>;
  } = {
    shown,
    owners: new Map(),
    show: jest.fn((options) => {
      const content = options as ToastPromiseContent & { id?: string };
      const id = content.id ?? `generated-${counter++}`;
      shown.set(id, content);
      keys.set(id, `${id}:${keyCounter++}`);
      return id;
    }),
    getKey: (id) => keys.get(id),
    replace: jest.fn((id, content) => {
      if (!shown.has(id)) return false;
      shown.set(id, content);
      return true;
    }),
    hide: jest.fn((id) => {
      shown.delete(id);
      keys.delete(id);
    }),
  };

  return controls;
}

describe('getPromiseLoadingContent', () => {
  it('shows a string as the label of a persistent loading toast', () => {
    expect(getPromiseLoadingContent({ loading: 'Saving' })).toEqual({
      label: 'Saving',
      isLoading: true,
      duration: 'persistent',
    });
  });

  it('adds the loading state to a config and keeps it persistent', () => {
    expect(
      getPromiseLoadingContent({
        loading: { label: 'Saving', description: 'Please wait', duration: 10 },
      })
    ).toEqual({
      label: 'Saving',
      description: 'Please wait',
      isLoading: true,
      duration: 'persistent',
    });
  });

  it('lets a config turn the spinner off', () => {
    expect(
      getPromiseLoadingContent({
        loading: { label: 'Saving', isLoading: false },
      })
    ).toMatchObject({ isLoading: false, duration: 'persistent' });
  });

  it('shows a custom component as a persistent toast', () => {
    expect(
      getPromiseLoadingContent({ loading: { component, duration: 10 } })
    ).toEqual({ component, duration: 'persistent' });
  });

  it('applies the shared presentation options to a default toast', () => {
    expect(
      getPromiseLoadingContent({
        loading: 'Saving',
        placement: 'bottom',
        isSwipeable: false,
        swipeDirection: 'horizontal',
      })
    ).toMatchObject({
      placement: 'bottom',
      isSwipeable: false,
      swipeDirection: 'horizontal',
    });
  });

  it('lets a state override a shared presentation option', () => {
    expect(
      getPromiseLoadingContent({
        loading: { label: 'Saving', isSwipeable: true },
        isSwipeable: false,
      })
    ).toMatchObject({ isSwipeable: true });
  });
});

describe('getPromiseSettledContent', () => {
  it('gives a success string the success variant and the default duration', () => {
    expect(
      getPromiseSettledContent(
        { loading: 'Saving', success: 'Saved' },
        'success',
        undefined
      )
    ).toEqual({
      label: 'Saved',
      variant: 'success',
      duration: DEFAULT_TOAST_DURATION,
    });
  });

  it('gives an error string the danger variant', () => {
    expect(
      getPromiseSettledContent(
        { loading: 'Saving', error: 'Failed' },
        'error',
        undefined
      )
    ).toMatchObject({ label: 'Failed', variant: 'danger' });
  });

  it('keeps the variant a config sets', () => {
    expect(
      getPromiseSettledContent(
        { loading: 'Saving', error: { label: 'Offline', variant: 'warning' } },
        'error',
        undefined
      )
    ).toMatchObject({ variant: 'warning' });
  });

  it('builds the state from the result of the promise', () => {
    expect(
      getPromiseSettledContent<{ count: number }>(
        { loading: 'Saving', success: (data) => `${data.count} saved` },
        'success',
        { count: 3 }
      )
    ).toMatchObject({ label: '3 saved' });
  });

  it('builds the state from the error of the promise', () => {
    expect(
      getPromiseSettledContent(
        {
          loading: 'Saving',
          error: (error) => ({ label: (error as Error).message }),
        },
        'error',
        new Error('No network')
      )
    ).toMatchObject({ label: 'No network', variant: 'danger' });
  });

  it('prefers the duration of the state over the shared one', () => {
    const options = {
      loading: 'Saving',
      success: { label: 'Saved', duration: 1000 },
      error: 'Failed',
      duration: 2000,
    };

    expect(
      getPromiseSettledContent(options, 'success', undefined)
    ).toMatchObject({ duration: 1000 });
    expect(getPromiseSettledContent(options, 'error', undefined)).toMatchObject(
      { duration: 2000 }
    );
  });

  it('passes a custom component with its duration', () => {
    expect(
      getPromiseSettledContent(
        { loading: 'Saving', success: { component, duration: 750 } },
        'success',
        undefined
      )
    ).toEqual({ component, duration: 750 });
  });

  it('does not set the loading state', () => {
    expect(
      getPromiseSettledContent(
        { loading: 'Saving', success: 'Saved' },
        'success',
        undefined
      )
    ).not.toHaveProperty('isLoading');
  });

  it('returns undefined when there is no state for the outcome', () => {
    expect(
      getPromiseSettledContent({ loading: 'Saving' }, 'success', undefined)
    ).toBeUndefined();
  });
});

describe('runToastPromise', () => {
  it('shows the loading toast and returns its ID', () => {
    const controls = createControls();
    const onShow = jest.fn();
    const onHide = jest.fn();

    const id = runToastPromise(controls, new Promise(() => {}), {
      loading: 'Saving',
      onShow,
      onHide,
    });

    expect(id).toBe('generated-0');
    expect(controls.show).toHaveBeenCalledWith({
      id: undefined,
      label: 'Saving',
      isLoading: true,
      duration: 'persistent',
      onShow,
      onHide,
    });
  });

  it('uses the given ID', () => {
    const controls = createControls();

    const id = runToastPromise(controls, new Promise(() => {}), {
      id: 'save',
      loading: 'Saving',
    });

    expect(id).toBe('save');
    expect(controls.shown.has('save')).toBe(true);
  });

  it('replaces the toast with the success state when the promise is fulfilled', async () => {
    const controls = createControls();

    const id = runToastPromise(controls, Promise.resolve(2), {
      loading: 'Saving',
      success: (count) => `${count} saved`,
      error: 'Failed',
    });
    await flush();

    expect(controls.shown.get(id)).toEqual({
      label: '2 saved',
      variant: 'success',
      duration: DEFAULT_TOAST_DURATION,
    });
  });

  it('replaces the toast with the error state when the promise is rejected', async () => {
    const controls = createControls();

    const id = runToastPromise(controls, Promise.reject(new Error('x')), {
      loading: 'Saving',
      success: 'Saved',
      error: 'Failed',
    });
    await flush();

    expect(controls.shown.get(id)).toMatchObject({
      label: 'Failed',
      variant: 'danger',
    });
  });

  it('hides the toast when there is no state for the outcome', async () => {
    const controls = createControls();

    const id = runToastPromise(controls, Promise.reject(new Error('x')), {
      loading: 'Saving',
      success: 'Saved',
    });
    await flush();

    expect(controls.hide).toHaveBeenCalledWith(id);
    expect(controls.shown.has(id)).toBe(false);
  });

  it('calls a function to get the promise', async () => {
    const controls = createControls();

    const id = runToastPromise(controls, () => Promise.resolve('done'), {
      loading: 'Saving',
      success: (value) => value,
    });
    await flush();

    expect(controls.shown.get(id)).toMatchObject({ label: 'done' });
  });

  it('treats a function that throws as a rejected promise', async () => {
    const controls = createControls();

    const id = runToastPromise(
      controls,
      () => {
        throw new Error('sync');
      },
      { loading: 'Saving', error: (error) => (error as Error).message }
    );
    await flush();

    expect(controls.shown.get(id)).toMatchObject({ label: 'sync' });
  });

  it('keeps a toast hidden that was hidden while the promise was pending', async () => {
    const controls = createControls();
    let resolve!: () => void;
    const pending = new Promise<void>((done) => (resolve = done));

    const id = runToastPromise(controls, pending, {
      loading: 'Saving',
      success: 'Saved',
    });
    controls.hide(id);
    resolve();
    await flush();

    expect(controls.shown.has(id)).toBe(false);
    expect(controls.show).toHaveBeenCalledTimes(1);
  });

  it('leaves alone a later toast that was given the ID of its hidden toast', async () => {
    const controls = createControls();
    let resolve!: () => void;
    const pending = new Promise<void>((done) => (resolve = done));

    runToastPromise(controls, pending, {
      id: 'save',
      loading: 'Saving',
      success: 'Saved',
    });
    controls.hide('save');
    controls.show({ id: 'save', label: 'An unrelated toast' });
    resolve();
    await flush();

    expect(controls.shown.get('save')).toEqual({
      id: 'save',
      label: 'An unrelated toast',
    });
  });

  it('takes over a shown toast with the same ID', () => {
    const controls = createControls();
    controls.show({ id: 'save', label: 'Old toast' });
    (controls.show as jest.Mock).mockClear();
    const onHide = jest.fn();

    const id = runToastPromise(controls, new Promise(() => {}), {
      id: 'save',
      loading: 'Saving',
      onHide,
    });

    expect(id).toBe('save');
    expect(controls.show).not.toHaveBeenCalled();
    expect(controls.replace).toHaveBeenCalledWith(
      'save',
      { label: 'Saving', isLoading: true, duration: 'persistent' },
      { onHide }
    );
  });

  it('lets only the latest promise settle a toast they share', async () => {
    const controls = createControls();
    let resolveFirst!: () => void;
    const first = new Promise<void>((done) => (resolveFirst = done));

    runToastPromise(controls, first, {
      id: 'save',
      loading: 'Saving 1',
      success: 'Saved 1',
    });
    runToastPromise(controls, new Promise(() => {}), {
      id: 'save',
      loading: 'Saving 2',
      success: 'Saved 2',
    });
    resolveFirst();
    await flush();

    expect(controls.shown.get('save')).toMatchObject({
      label: 'Saving 2',
      isLoading: true,
    });
  });

  it('switches between custom components', async () => {
    const controls = createControls();

    const id = runToastPromise(controls, Promise.resolve(), {
      loading: { component },
      success: { component: otherComponent, duration: 750 },
    });

    expect(controls.shown.get(id)).toMatchObject({
      component,
      duration: 'persistent',
    });

    await flush();

    expect(controls.shown.get(id)).toEqual({
      component: otherComponent,
      duration: 750,
    });
  });
});
