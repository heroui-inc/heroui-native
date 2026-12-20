import type { TextProps as BaseTextProps } from '../../helpers/internal/types';

export type TextType = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'body' | 'body-sm' | 'body-xs' | 'code';
export type TextAlign = 'start' | 'center' | 'end' | 'justify';
export type TextColor = 'default' | 'muted';
export type TextWeight = 'normal' | 'medium' | 'semibold' | 'bold';

export interface TextProps extends Omit<BaseTextProps, 'color'> {
  type?: TextType;
  align?: TextAlign;
  color?: TextColor;
  weight?: TextWeight;
}
