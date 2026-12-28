import type { TextProps } from 'react-native';
import type { TextType } from './text.types';

/**
 * Display names for Text components
 */
export const DISPLAY_NAME = {
  TEXT_ROOT: 'HeroUINative.Text',
  TEXT_HEADING: 'HeroUINative.Text.Heading',
  TEXT_PARAGRAPH: 'HeroUINative.Text.Paragraph',
  TEXT_CODE: 'HeroUINative.Text.Code',
} as const;

export const DYNAMIC_TYPE_RAMP: Record<TextType, TextProps['dynamicTypeRamp']> =
  {
    'h1': 'largeTitle',
    'h2': 'title1',
    'h3': 'title2',
    'h4': 'title3',
    'h5': 'headline',
    'h6': 'subheadline',
    'body': 'body',
    'body-sm': 'body',
    'body-xs': 'footnote',
    'code': 'body',
  };
