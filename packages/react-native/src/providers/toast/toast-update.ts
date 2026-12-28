import type { ToastStoreUpdate } from './toast-store';
import type {
  ToastContentConfig,
  ToastItem,
  ToastUpdateOptions,
} from './types';

/**
 * Keys of the update options that are not content of the default toast
 */
const NON_CONTENT_KEYS: ReadonlySet<string> = new Set([
  'id',
  'component',
  'duration',
  'onShow',
  'onHide',
]);

/**
 * The content fields of show / update options: everything except the ID,
 * the component, the duration and the callbacks. `undefined` when there are
 * none.
 */
export function getToastContent(
  options: object
): ToastContentConfig | undefined {
  const source = options as Record<string, unknown>;
  let content: Record<string, unknown> | undefined;
  for (const key in source) {
    if (!NON_CONTENT_KEYS.has(key)) {
      content ??= {};
      content[key] = source[key];
    }
  }
  return content as ToastContentConfig | undefined;
}

/**
 * What a `toast.update()` call changes on a shown toast
 */
export interface ToastUpdateResolution {
  /**
   * Changes for `ToastStore.update`. For a toast that becomes (or stays) a
   * default toast the component is missing: the caller builds it from
   * `config`.
   */
  changes: ToastStoreUpdate;
  /**
   * Content of the default toast after the update. Set when the update has
   * content fields; `undefined` when the toast keeps its component or gets a
   * custom one.
   */
  config?: ToastContentConfig;
}

/**
 * Works out what `toast.update(id, options)` changes on `item`.
 *
 * - A string sets the label.
 * - `component` replaces the toast with that custom component.
 * - Content fields (`label`, `description`, `variant`, `icon`, ...) are
 *   merged into the content the toast was shown with; a field that is
 *   present replaces the current one, also when it is `undefined`. On a
 *   toast shown with a custom component they replace it with the default
 *   toast.
 * - `duration` applies when it is defined; `onHide` when it is present.
 */
export function resolveToastUpdate(
  item: ToastItem,
  options: string | ToastUpdateOptions
): ToastUpdateResolution {
  const patch: Record<string, unknown> =
    typeof options === 'string' ? { label: options } : { ...options };

  const changes: ToastStoreUpdate = {};

  if (patch.duration !== undefined) {
    changes.duration = patch.duration as ToastItem['duration'];
  }
  if ('onHide' in patch) {
    changes.onHide = patch.onHide as ToastItem['onHide'];
  }

  if (patch.component !== undefined) {
    changes.component = patch.component as ToastItem['component'];
    changes.config = undefined;
    changes.isIndexIndependent = false;
    return { changes };
  }

  const content = getToastContent(patch);

  if (!content) return { changes };

  return { changes, config: { ...item.config, ...content } };
}
