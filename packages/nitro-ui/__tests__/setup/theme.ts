import { Uniwind } from 'uniwind';
import 'virtual:heroui-theme';

// The library resets the device after each test without telling listeners, so follow it here.
beforeEach(() => {
  Uniwind.setTheme('light');
  Uniwind.setTheme('system');
});
