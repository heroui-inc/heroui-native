import type { ReactNode } from 'react';
import type { MotionDisableAllAnimation } from '../../helpers/internal/motion';

/**
 * Props for GlobalAnimationSettingsProvider component
 */
export interface GlobalAnimationSettingsProviderProps {
  /**
   * Global animation setting
   * When set to 'disable-all', all animations across the app will be disabled
   */
  animation?: MotionDisableAllAnimation;
  /**
   * Child components to render within the provider
   */
  children: ReactNode;
}

/**
 * Context value for global animation settings
 */
export interface GlobalAnimationSettingsContextValue {
  /**
   * Whether all animations should be disabled globally
   */
  globalIsAllAnimationsDisabled: boolean;
}
