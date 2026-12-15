import type * as React from 'react';
import type {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';

// Base utility types

/**
 * A part's state, as a `render` function gets it. It is read from the part's
 * `data-*` attributes, so it holds the flags that part carries (`data-open`
 * is `isOpen`) and nothing else: a flag the part doesn't have is `undefined`.
 * The attributes of each part are listed in the data attributes guide.
 */
interface RenderState {
  readonly isPressed?: boolean;
  readonly isFocused?: boolean;
  readonly isDragging?: boolean;
  readonly isSelected?: boolean;
  readonly isOpen?: boolean;
  readonly isSubMenuOpen?: boolean;
  readonly isExpanded?: boolean;
  readonly isDisabled?: boolean;
  readonly isInvalid?: boolean;
  readonly isReadonly?: boolean;
  readonly isRequired?: boolean;
  readonly isLoading?: boolean;
  readonly isFilled?: boolean;
  readonly isActive?: boolean;
  readonly isComplete?: boolean;
  readonly isPlaceholder?: boolean;
  readonly isVisible?: boolean;
  readonly isStacked?: boolean;
  readonly isReady?: boolean;
  readonly isLoaded?: boolean;
  /** Attributes of your own: `data-side="top"` is `side: 'top'` */
  readonly [key: string]: boolean | string | undefined;
}

/**
 * A function for the `render` prop: it gets the props the part would give
 * its own element (the ref included) and the part's state, and returns the
 * element to render instead. Spread the props on it.
 */
type RenderFunction<Props, State = RenderState> = (
  props: Props,
  state: State
) => React.ReactElement;

/**
 * Replaces the element a part renders.
 * - an element: the part's props are merged into it (handlers both run,
 *   `className` and `style` are combined, anything else the element wins)
 * - a function: you get the props and the state and spread them yourself
 *
 * The part's children stay on the part.
 */
type RenderProp<Props, State = RenderState> =
  | React.ReactElement
  | RenderFunction<Props, State>;

/**
 * The props a part hands to `render`: those of the element it would render
 * itself (the ref included). `children` are the part's own, so they are
 * plain nodes and the props spread onto any component, a Button included.
 */
type RenderProps<T extends React.ElementType<any>> = Omit<
  React.ComponentPropsWithRef<T>,
  'children'
> & { children?: React.ReactNode };

/**
 * The props an image part hands to `render`. An interface, not an alias:
 * generated declarations refer to it by name instead of writing out React
 * Native's image props, whose own types are not exported.
 */
interface ImageRenderProps extends RenderProps<typeof Image> {}

/**
 * Component props with the optional `render` prop, which replaces the
 * element the component renders
 */
type ComponentPropsWithRender<T extends React.ElementType<any>> =
  React.ComponentPropsWithoutRef<T> & {
    /**
     * Replaces the element this part renders: an element to merge the part's
     * props into, or a function that gets the props and the part's state.
     * The children stay on the part.
     *
     * @example
     * <Dialog.Trigger render={<Button variant="secondary" />}>Open</Dialog.Trigger>
     * @example
     * <Dialog.Trigger render={(props, { isOpen }) => <MyPressable {...props} />}>
     *   Open
     * </Dialog.Trigger>
     */
    render?: RenderProp<RenderProps<T>>;
  };

// Ref types

/**
 * Reference type for React Native View component
 * Used for forwarding refs to View elements
 */
interface ViewRef extends React.ComponentRef<typeof View> {}

/**
 * Reference type for React Native Pressable component
 * Used for forwarding refs to Pressable elements
 */
interface PressableRef extends React.ComponentRef<typeof Pressable> {}

/**
 * Reference type for React Native Image component
 * Used for forwarding refs to Image elements
 */
interface ImageRef extends React.ComponentRef<typeof Image> {}

/**
 * Reference type for React Native ScrollView component
 * Used for forwarding refs to ScrollView elements
 */
interface ScrollViewRef extends React.ComponentRef<typeof ScrollView> {}

/**
 * Reference type for React Native Text component
 * Used for forwarding refs to Text elements
 */
interface TextRef extends React.ComponentRef<typeof Text> {}

/**
 * Reference type for React Native TextInput component.
 * Used for forwarding refs to text input elements.
 *
 * Resolved via `React.ComponentRef` so it matches the native input instance
 * on both the legacy class-based types and the Strict TypeScript API
 * (`TextInputInstance` from React Native 0.87+). Using `typeof TextInput`
 * as a ref type is incompatible with the Strict API, where `TextInput` is
 * the component function rather than the instance.
 */
interface TextInputRef extends React.ComponentRef<typeof TextInput> {}

/** Preserve the native ref alias when component declarations are generated. */
type TextInputComponent<Props> = React.ForwardRefExoticComponent<
  React.PropsWithoutRef<Props> & React.RefAttributes<TextInputRef>
>;

// Component props without `render`

/**
 * View props of a part that always renders its own View: a layer, an
 * indicator, a thumb. Its content is replaceable through `children`.
 */
type PlainViewProps = React.ComponentPropsWithoutRef<typeof View>;

/**
 * Text props of a part that always renders its own Text. Its look is
 * `className` and `style`, its content `children`.
 */
type PlainTextProps = React.ComponentPropsWithoutRef<typeof Text>;

// Component props with `render`

/** View props, and `render` to replace the View */
interface RenderableViewProps extends ComponentPropsWithRender<typeof View> {}

/** Pressable props, and `render` to replace the Pressable */
interface RenderablePressableProps
  extends ComponentPropsWithRender<typeof Pressable> {}

/** Text props, and `render` to replace the Text */
interface RenderableTextProps extends ComponentPropsWithRender<typeof Text> {}

/**
 * Interface for components that can be force mounted even when normally hidden
 */
interface ForceMountable {
  /**
   * Whether to force mount the component in the DOM
   * Useful for animation purposes when component needs to be present but hidden
   */
  forceMount?: true | undefined;
}

/**
 * Interface for defining spacing/padding from screen edges
 */
interface Insets {
  /**
   * Distance from the top edge in pixels
   */
  top?: number;
  /**
   * Distance from the bottom edge in pixels
   */
  bottom?: number;
  /**
   * Distance from the left edge in pixels
   */
  left?: number;
  /**
   * Distance from the right edge in pixels
   */
  right?: number;
}

/**
 * Props for components that need to be positioned relative to a trigger element
 * Certain props are only available on the native version of the component.
 * @docs For the web version, see the Radix documentation https://www.radix-ui.com/primitives
 */
interface PositionedContentProps {
  /**
   * Whether to force mount the component in the DOM
   */
  forceMount?: true | undefined;
  /**
   * Custom styles to apply to the positioned content
   */
  style?: ViewStyle;
  /**
   * Offset along the alignment axis in pixels
   */
  alignOffset?: number;
  /**
   * Screen edge insets to respect when positioning
   */
  insets?: Insets;
  /**
   * Whether to automatically adjust position to avoid screen edges
   * @default true
   */
  avoidCollisions?: boolean;
  /**
   * Alignment relative to the trigger element
   * @default 'start'
   */
  align?: 'start' | 'center' | 'end';
  /**
   * Preferred placement of the trigger element to position against
   * @default 'bottom'
   */
  placement?: 'top' | 'bottom' | 'left' | 'right';
  /**
   * Offset from the trigger element in pixels
   * @default 0
   */
  offset?: number;
  /**
   * Whether to disable the automatic positioning styles
   * Useful when you want to handle positioning manually
   * @default false
   */
  disablePositioningStyle?: boolean;
}

export type {
  ComponentPropsWithRender,
  ForceMountable,
  ImageRef,
  ImageRenderProps,
  Insets,
  PlainTextProps,
  PlainViewProps,
  PositionedContentProps,
  PressableRef,
  RenderablePressableProps,
  RenderableTextProps,
  RenderableViewProps,
  RenderFunction,
  RenderProp,
  RenderProps,
  RenderState,
  ScrollViewRef,
  TextInputComponent,
  TextInputRef,
  TextRef,
  ViewRef,
};
