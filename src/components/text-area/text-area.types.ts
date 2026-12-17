import type { TextInputRef } from '../../helpers/internal/types';
import type { InputProps } from '../input/input.types';

/**
 * Props for the TextArea component
 */
export interface TextAreaProps extends Omit<InputProps, 'ref' | 'bind'> {}

/**
 * Reference type for the TextArea component.
 */
export type TextAreaRef = TextInputRef;
