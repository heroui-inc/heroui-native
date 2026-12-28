/**
 * Display names for Toast components
 */
export const DISPLAY_NAME = {
  TOAST_ROOT: 'HeroUINitro.Toast.Root',
  TOAST_BACKGROUND: 'HeroUINitro.Toast.Background',
  TOAST_TITLE: 'HeroUINitro.Toast.Title',
  TOAST_DESCRIPTION: 'HeroUINitro.Toast.Description',
  TOAST_ACTION: 'HeroUINitro.Toast.Action',
  TOAST_CLOSE: 'HeroUINitro.Toast.Close',
} as const;

/** heroui-native's stack animation defaults: [front, one step back] (opacity: [last visible, hidden]). */
export const STACK_ANIMATION_DEFAULTS = {
  opacity: [1, 0] as [number, number],
  translateY: [0, 10] as [number, number],
  scale: [1, 0.97] as [number, number],
  duration: 300,
};
