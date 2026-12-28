import type { ReactNode } from 'react';

/**
 * The text of a part, when its children are plain text: a string, a number
 * or a list of those. `undefined` for anything else (elements).
 */
export function getAnnouncementText(children: ReactNode): string | undefined {
  if (typeof children === 'string') return children;
  if (typeof children === 'number') return String(children);
  if (Array.isArray(children)) {
    let text = '';
    for (const child of children) {
      if (typeof child === 'string' || typeof child === 'number') {
        text += child;
      } else if (child !== null && child !== undefined && child !== false) {
        return undefined;
      }
    }
    return text === '' ? undefined : text;
  }
  return undefined;
}
