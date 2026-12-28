let KeyboardControllerPackage: any;

try {
  KeyboardControllerPackage = require('react-native-keyboard-controller');
} catch (_error) {
  /* react-native-keyboard-controller is an optional peer dependency */
}

export default KeyboardControllerPackage;
