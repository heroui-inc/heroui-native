import { Children, isValidElement, type ReactNode } from 'react';
import { DISPLAY_NAME } from './bottom-sheet.constants';
import type { BottomSheetContentProps } from './bottom-sheet.types';

function hasDisplayName(child: ReactNode, displayName: string) {
  return isValidElement(child) && (child.type as { displayName?: string }).displayName === displayName;
}

/** A Header or Footer with `isSticky`: it renders in the sheet's own header or footer slot. */
export function isStickyPart(child: ReactNode) {
  return (
    isValidElement<{ isSticky?: boolean }>(child) &&
    child.props.isSticky === true &&
    (hasDisplayName(child, DISPLAY_NAME.HEADER) || hasDisplayName(child, DISPLAY_NAME.FOOTER))
  );
}

/** Finds the sticky Header or Footer inside `BottomSheet.Content`, like heroui-native. */
export function getStickyPart(
  children: ReactNode,
  displayName: typeof DISPLAY_NAME.HEADER | typeof DISPLAY_NAME.FOOTER
) {
  const content = Children.toArray(children).find((child) => hasDisplayName(child, DISPLAY_NAME.CONTENT));
  if (!isValidElement<BottomSheetContentProps>(content)) return undefined;
  return Children.toArray(content.props.children).find(
    (child) => isStickyPart(child) && hasDisplayName(child, displayName)
  );
}
