import type { SheetDetent } from 'heroui-nitro-sheet';

/**
 * Display names for BottomSheet components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.BottomSheet.Root',
  CONTENT: 'HeroUINitro.BottomSheet.Content',
  HEADER: 'HeroUINitro.BottomSheet.Header',
  BODY: 'HeroUINitro.BottomSheet.Body',
  FOOTER: 'HeroUINitro.BottomSheet.Footer',
  CLOSE: 'HeroUINitro.BottomSheet.Close',
  TITLE: 'HeroUINitro.BottomSheet.Title',
  DESCRIPTION: 'HeroUINitro.BottomSheet.Description',
} as const;

/** heroui-native's default: the sheet is as tall as its content. */
export const DEFAULT_DETENTS: SheetDetent[] = ['auto'];
