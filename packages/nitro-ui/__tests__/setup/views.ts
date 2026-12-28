// Views in the testing library have no frames, and their animations never finish. HeroUI's overlays
// measure their trigger and unmount when their exit animation ends, so give views both.
// This runs before the library's own setup, which loads `test-renderer`.

type RootOptions = NonNullable<Parameters<typeof import('test-renderer').createRoot>[0]>;

type Instance = Parameters<NonNullable<RootOptions['createRefValue']>>[0];

/** The frame a view reports where its layout sets no size in points: tests run no layout. */
const VIEW_FRAME = { x: 0, y: 200, width: 120, height: 40 };

function frameOf(instance: Instance) {
  const { width, height } = instance.props.layout ?? {};

  return {
    ...VIEW_FRAME,
    width: typeof width === 'number' ? width : VIEW_FRAME.width,
    height: typeof height === 'number' ? height : VIEW_FRAME.height,
  };
}

let isCompleting = false;

/**
 * Animations land on their final value at once and complete right after, as on a device but instantly.
 * One started by another's completion, such as a blinking caret's next blink, waits for a timer, so an
 * endless animation doesn't block the test.
 */
function createAnimator(update: () => void) {
  const completions: ((finished: boolean) => void)[] = [];
  let isStopped = false;

  return {
    startAnimation() {
      update();
      const schedule = isCompleting ? (callback: () => void) => setTimeout(callback, 10) : queueMicrotask;
      schedule(() => {
        if (isStopped) return;
        isCompleting = true;
        completions.forEach((completion) => completion(true));
        isCompleting = false;
      });
    },
    stopAnimation() {
      isStopped = true;
    },
    addCompletion(completion: (finished: boolean) => void) {
      completions.push(completion);
    },
  };
}

/** What a component last set on a native view, which has no other trace in the rendered tree. */
export type NativeState = { scale?: number; translateX?: number; rotation?: number; background?: number };

/** Gives a view stand-in frames and animations, and remembers its transform and color. */
function withViewBehavior<T extends object>(view: T, instance: Instance): T {
  const nativeState: NativeState = {};

  return Object.assign(view, {
    nativeState,
    setScale: (scale: number) => void (nativeState.scale = scale),
    setTranslation: (x: number) => void (nativeState.translateX = x),
    setRotation: (degrees: number) => void (nativeState.rotation = degrees),
    setBackgroundColor: (color: number) => void (nativeState.background = color),
    getFrame: () => frameOf(instance),
    getFrameInWindow: () => frameOf(instance),
    animate: (_duration: number, _curve: unknown, update: () => void) => createAnimator(update),
    animateSpring: (_duration: number, _damping: number, update: () => void) => createAnimator(update),
  });
}

/** Text inputs track their focus in the testing library but don't report it, as the native ones do. */
function withFocusEvents<T extends object>(input: T): T {
  const listeners = new Set<(isFocused: boolean) => void>();
  let isFocused = false;

  Object.defineProperty(input, 'isFocused', {
    get: () => isFocused,
    set: (next: boolean) => {
      if (next === isFocused) return;
      isFocused = next;
      listeners.forEach((listener) => listener(next));
    },
  });

  return Object.assign(input, {
    addOnFocusChangedListener(listener: (isFocused: boolean) => void) {
      listeners.add(listener);

      return { remove: () => listeners.delete(listener) };
    },
  });
}

vi.mock('test-renderer', async (importOriginal) => {
  const original = await importOriginal<typeof import('test-renderer')>();

  return {
    ...original,
    createRoot: (options: RootOptions) =>
      original.createRoot({
        ...options,
        createRefValue: (instance) => {
          const view = withViewBehavior(options.createRefValue!(instance) as object, instance);

          return instance.type === 'TextInput' ? withFocusEvents(view) : view;
        },
      }),
  };
});
