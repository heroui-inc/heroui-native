/** Digits only. */
export const REGEXP_ONLY_DIGITS = '^\\d+$';

/** Letters only. */
export const REGEXP_ONLY_CHARS = '^[a-zA-Z]+$';

/** Digits and letters. */
export const REGEXP_ONLY_DIGITS_AND_CHARS = '^[a-zA-Z0-9]+$';

/**
 * The default paste transformer: the first run of exactly `maxLength` digits in the pasted text
 * (not preceded or followed by another digit), so "Your code is 123456." pastes as 123456.
 */
export function defaultPasteTransformer(maxLength: number) {
  const otpRegex = new RegExp(`(?<!\\d)(\\d{${maxLength}})(?!\\d)`);
  return (pasted: string): string => pasted.match(otpRegex)?.[1] ?? '';
}
