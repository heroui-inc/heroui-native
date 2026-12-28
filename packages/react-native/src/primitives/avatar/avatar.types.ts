import type { Image, ImageSourcePropType } from 'react-native';
import type {
  ComponentPropsWithRender,
  ImageRef,
  RenderableViewProps,
  ViewRef,
} from '../../helpers/internal/types';

/**
 * Represents the loading state of an avatar image.
 * - 'loading': Image is currently being loaded
 * - 'loaded': Image has successfully loaded
 * - 'error': Image failed to load or source is invalid
 */
type AvatarStatus = 'loading' | 'loaded' | 'error';

/**
 * Props for the Avatar root component.
 * Extends RenderableViewProps to support the `render` prop.
 */
type RootProps = RenderableViewProps & {
  /**
   * Alternative text description for the avatar, used for accessibility.
   * @default 'Avatar'
   */
  alt?: string;
};

/**
 * Props for the Avatar image component.
 * Extends React Native Image props with additional avatar-specific functionality.
 */
type ImageProps = Omit<
  ComponentPropsWithRender<typeof Image>,
  'alt' | 'source' | 'children'
> & {
  /** Source of the image */
  source: ImageSourcePropType | undefined;
  /** Callback fired when the loading status changes */
  onLoadingStatusChange?: (status: AvatarStatus) => void;
};

/**
 * Props for the Avatar fallback component.
 * Displayed when the image fails to load or is in error state.
 */
type FallbackProps = RenderableViewProps;

/** Reference type for the Avatar root component */
type RootRef = ViewRef;
/** Reference type for the Avatar fallback component */
type FallbackRef = ViewRef;

export type {
  AvatarStatus,
  FallbackProps,
  FallbackRef,
  ImageProps,
  ImageRef,
  RootProps,
  RootRef,
};
