/**
 * How `toast.update()` options turn into changes of a shown toast.
 */
import { getToastContent, resolveToastUpdate } from '../toast-update';
import type { ToastItem } from '../types';

const component = () => null as never;

function item(overrides: Partial<ToastItem> = {}): ToastItem {
  return {
    id: 'a',
    key: 'a:0',
    version: 0,
    component,
    duration: 4000,
    ...overrides,
  };
}

describe('getToastContent', () => {
  it('keeps content fields and drops id, component, duration and callbacks', () => {
    expect(
      getToastContent({
        id: 'a',
        duration: 1000,
        onShow: () => {},
        onHide: () => {},
        label: 'Saved',
        variant: 'success',
      })
    ).toEqual({ label: 'Saved', variant: 'success' });
  });

  it('returns undefined when there is no content field', () => {
    expect(getToastContent({ id: 'a', duration: 1000 })).toBeUndefined();
  });

  it('keeps a content field that is present with an undefined value', () => {
    expect(getToastContent({ description: undefined })).toEqual({
      description: undefined,
    });
  });
});

describe('resolveToastUpdate', () => {
  it('sets the label from a string and keeps the other content', () => {
    const shown = item({ config: { label: 'Saving', variant: 'accent' } });

    expect(resolveToastUpdate(shown, 'Saved')).toEqual({
      changes: {},
      config: { label: 'Saved', variant: 'accent' },
    });
  });

  it('merges content fields into the content the toast was shown with', () => {
    const shown = item({
      config: { label: 'Saving', description: 'Please wait' },
    });

    const { config } = resolveToastUpdate(shown, {
      label: 'Saved',
      variant: 'success',
    });

    expect(config).toEqual({
      label: 'Saved',
      description: 'Please wait',
      variant: 'success',
    });
  });

  it('ends the loading state and keeps the other content', () => {
    const shown = item({ config: { label: 'Saving', isLoading: true } });

    const { changes, config } = resolveToastUpdate(shown, {
      isLoading: false,
      variant: 'success',
    });

    expect(changes).toEqual({});
    expect(config).toEqual({
      label: 'Saving',
      isLoading: false,
      variant: 'success',
    });
  });

  it('keeps the loading state when the update does not mention it', () => {
    const shown = item({ config: { label: 'Saving', isLoading: true } });

    expect(resolveToastUpdate(shown, 'Still saving').config).toEqual({
      label: 'Still saving',
      isLoading: true,
    });
  });

  it('clears a content field that is present as undefined', () => {
    const shown = item({
      config: { label: 'Saving', description: 'Please wait' },
    });

    const { config } = resolveToastUpdate(shown, {
      label: 'Saved',
      description: undefined,
    });

    expect(config).toEqual({ label: 'Saved', description: undefined });
  });

  it('does not change the item it reads from', () => {
    const shownConfig = { label: 'Saving' };
    const shown = item({ config: shownConfig });

    resolveToastUpdate(shown, { label: 'Saved' });

    expect(shownConfig).toEqual({ label: 'Saving' });
  });

  it('turns a custom component toast into a default toast for content fields', () => {
    const shown = item();

    expect(resolveToastUpdate(shown, { label: 'Done' })).toEqual({
      changes: {},
      config: { label: 'Done' },
    });
  });

  it('replaces the toast with a custom component and drops its content', () => {
    const shown = item({
      config: { label: 'Saving' },
      isIndexIndependent: true,
    });
    const next = () => null as never;

    expect(resolveToastUpdate(shown, { component: next })).toEqual({
      changes: {
        component: next,
        config: undefined,
        isIndexIndependent: false,
      },
    });
  });

  it('applies a duration that is defined and ignores an undefined one', () => {
    const shown = item({ config: { label: 'Saving' } });

    expect(resolveToastUpdate(shown, { duration: 1000 })).toEqual({
      changes: { duration: 1000 },
    });
    expect(resolveToastUpdate(shown, { duration: 'persistent' })).toEqual({
      changes: { duration: 'persistent' },
    });
    expect(resolveToastUpdate(shown, { duration: undefined })).toEqual({
      changes: {},
    });
  });

  it('replaces onHide when the key is present, also with undefined', () => {
    const shown = item();
    const onHide = () => {};

    expect(resolveToastUpdate(shown, { onHide })).toEqual({
      changes: { onHide },
    });
    expect(resolveToastUpdate(shown, { onHide: undefined })).toEqual({
      changes: { onHide: undefined },
    });
  });

  it('keeps the component when the update has no content and no component', () => {
    const shown = item({ config: { label: 'Saving' } });

    const resolution = resolveToastUpdate(shown, { duration: 1000 });

    expect(resolution.config).toBeUndefined();
    expect('component' in resolution.changes).toBe(false);
  });
});
