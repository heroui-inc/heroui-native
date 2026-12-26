// The testing library stubs native classes with no-ops. These stand in for HeroUI's own native modules.
import type { ViewController } from 'nitro-ui-renderer/hybrids';

type AnyRecord = Record<PropertyKey, any>;

const proxy = (globalThis as AnyRecord).NitroModulesProxy;

let rootController: ViewController | undefined;

/** Overlays fill the window, so their controller is the simulated device's. */
export function setRootController(controller: ViewController) {
  rootController = controller;
}

const createdViews: FakeNativeView[] = [];

/** The newest of our own native views of a kind, e.g. `ToastStackView`, to check what it was given. */
export const latestNativeView = (name: string) =>
  createdViews.findLast((view) => view.constructor.name === name) as AnyRecord | undefined;

/** Base of our fake native views; members a fake doesn't define are the library's no-op stubs. */
class FakeNativeView {
  constructor() {
    const stub = proxy.createHybridObject('HeroUINativeView');

    const view = new Proxy(this, {
      get: (target, key, receiver) =>
        key in target || typeof key === 'symbol' || key === 'then' ? Reflect.get(target, key, receiver) : stub[key],
    });
    createdViews.push(view);

    return view;
  }
}

class OverlayView extends FakeNativeView {
  isVisible = false;
}

class OverlayContentView extends FakeNativeView {
  get viewController() {
    return rootController;
  }
}

class ToastItemView extends FakeNativeView {}

/** The native toast queue, without its timers and exit motion. */
class ToastStackView extends FakeNativeView {
  private ids: string[] = [];
  onToastRemoved: ((id: string) => void) | undefined;
  onToastExited: ((id: string) => void) | undefined;

  show(_item: ToastItemView, id: string) {
    this.ids.push(id);
  }

  hide(ids: string[]) {
    for (const id of ids.filter((candidate) => this.ids.includes(candidate))) {
      this.ids = this.ids.filter((candidate) => candidate !== id);
      this.onToastRemoved?.(id);
      this.onToastExited?.(id);
    }
  }

  hideFront() {
    this.hide(this.ids.slice(-1));
  }

  hideAll() {
    this.hide([...this.ids]);
  }
}

/** The native sheet, without its motion. Its events don't run: tests never set props on native views. */
class BottomSheetView extends FakeNativeView {
  isPresented = false;

  async present() {
    this.isPresented = true;
  }

  async dismiss() {
    this.isPresented = false;
  }
}

class BottomSheetContentView extends OverlayContentView {}

/** The platform of the running Vitest project; the testing library has none of its own. */
class Platform {
  static OS = process.env.TEST_PLATFORM;
}

const fakeClasses: Record<string, unknown> = {
  'core.Platform': Platform,
  'herouiteleport.OverlayView': OverlayView,
  'herouiteleport.OverlayContentView': OverlayContentView,
  'herouisheet.BottomSheetView': BottomSheetView,
  'herouisheet.BottomSheetContentView': BottomSheetContentView,
  'herouitoast.ToastItemView': ToastItemView,
  'herouitoast.ToastStackView': ToastStackView,
};

const getHybridClass = proxy.getHybridClass;
const NativeApplication = getHybridClass('renderer.Application');

// `PortalHost` creates its portals' root with this.
fakeClasses['renderer.Application'] = new Proxy(NativeApplication, {
  get: (target, key) => (key === 'createView' ? () => new FakeNativeView() : target[key]),
});

proxy.getHybridClass = (name: string) => fakeClasses[name] ?? getHybridClass(name);

/** Roots our portals render into, unlike the List cells the testing library handles. */
export const isPortalRoot = (view: unknown) => view instanceof FakeNativeView;

// Real enough for "check again on the next frame" loops.
globalThis.requestAnimationFrame ??= (callback) => setTimeout(() => callback(performance.now()), 0) as never;
globalThis.cancelAnimationFrame ??= (id) => clearTimeout(id);
