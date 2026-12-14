import type {
  PressableRef,
  RenderablePressableProps,
  RenderableTextProps,
  RenderableViewProps,
  TextRef,
  ViewRef,
} from '../../helpers/internal/types';

/**
 * Context for the toast root component
 */
type RootContext = {
  /** Unique identifier for the toast */
  nativeID: string;
};

/**
 * Props for the toast root component
 */
type RootProps = RenderableViewProps & {
  /** Unique identifier for the toast */
  id?: string | number;
};

/**
 * Props for the toast title component
 */
type TitleProps = RenderableTextProps;

/**
 * Props for the toast description component
 */
type DescriptionProps = RenderableTextProps;

/**
 * Props for the toast action component
 */
type ActionProps = RenderablePressableProps & {
  /** Alternative label for the action button for accessibility */
  altText?: string;
};

/**
 * Props for the toast close button component
 */
type CloseProps = RenderablePressableProps;

/**
 * Ref type for the toast root
 */
type RootRef = ViewRef;

/**
 * Ref type for the toast title
 */
type TitleRef = TextRef;

/**
 * Ref type for the toast description
 */
type DescriptionRef = TextRef;

/**
 * Ref type for the toast action button
 */
type ActionRef = PressableRef;

/**
 * Ref type for the toast close button
 */
type CloseRef = PressableRef;

export type {
  ActionProps,
  ActionRef,
  CloseProps,
  CloseRef,
  DescriptionProps,
  DescriptionRef,
  RootContext,
  RootProps,
  RootRef,
  TitleProps,
  TitleRef,
};
