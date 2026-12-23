jest.mock('../src/helpers/internal/motion', () => ({
  useMotionRootDisabled: () => false,
}));
jest.mock('uniwind', () => ({
  withUniwind: (component: unknown) => component,
}));
jest.mock('../src/helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
  ThemeBackground: require('react-native').View,
  useHasDefaultThemeBackground: () => false,
  CloseIcon: () => null,
}));
jest.mock('../src/components/search-field/search-icon', () => ({
  SearchIcon: () => null,
}));
jest.mock('../src/components/button', () => ({
  Button: (props: { isDisabled?: boolean }) =>
    require('react').createElement(require('react-native').Pressable, {
      ...props,
      disabled: props.isDisabled,
    }),
}));
jest.mock('../src/components/pressable-feedback', () => ({
  usePressableFeedback: () => ({ isPressed: false, isDisabled: false }),
}));

export {
  SearchField,
  useSearchField,
  useSearchFieldSubscription,
  type SearchFieldRef,
  type SearchFieldSubscribeOptions,
} from '../src/components/search-field';
