/**
 * Display names for Toast components
 */
export const DISPLAY_NAME = {
  TOAST_ROOT: 'HeroUINative.Toast.Root',
  TOAST_BACKGROUND: 'HeroUINative.Toast.Background',
  TOAST_INDICATOR: 'HeroUINative.Toast.Indicator',
  TOAST_TITLE: 'HeroUINative.Toast.Title',
  TOAST_DESCRIPTION: 'HeroUINative.Toast.Description',
  TOAST_ACTION: 'HeroUINative.Toast.Action',
  TOAST_CLOSE: 'HeroUINative.Toast.Close',
  TOAST_PROGRESS: 'HeroUINative.Toast.Progress',
} as const;

/**
 * Number of toasts that stay visible as a pile behind the last row of an
 * expanded stack. They are the toasts beyond `maxVisibleToasts`: the pile
 * tells that the list has more toasts than the rows it shows.
 */
export const EXPANDED_PILE_SIZE = 2;
