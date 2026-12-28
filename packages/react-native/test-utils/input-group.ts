jest.mock('../src/helpers/internal/motion', () => ({
  useMotionRootDisabled: () => false,
}));
jest.mock('../src/helpers/internal/components', () => ({
  HeroTextInput: require('react-native').TextInput,
  ThemeBackground: require('react-native').View,
  useHasDefaultThemeBackground: () => false,
}));

export { useInputSubscription, type InputRef } from '../src/components/input';
export { InputGroup } from '../src/components/input-group';
