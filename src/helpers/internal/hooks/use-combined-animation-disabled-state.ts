import { useGlobalAnimationSettings } from '../../../providers/animation-settings';
import { useAnimationSettings } from '../contexts/animation-settings-context';

/**
 * Hook to combine global, parent, and own animation disabled states
 *
 * @description
 * This hook combines three sources of animation disabled state:
 * 1. Global state from GlobalAnimationSettingsProvider (including the
 *    system's Reduce Motion setting)
 * 2. Parent state from AnimationSettingsContext (component tree cascading)
 * 3. Own state: the component's `animation` prop set to `'disable-all'`
 *
 * Any of the three turns motion off for the component and its parts.
 *
 * @param animation - The component's `animation` prop
 * @returns Combined isAllAnimationsDisabled value
 *
 * @example
 * ```tsx
 * const isAllAnimationsDisabled = useCombinedAnimationDisabledState(animation);
 * ```
 */
export function useCombinedAnimationDisabledState(animation: unknown): boolean {
  const { globalIsAllAnimationsDisabled } = useGlobalAnimationSettings();

  const parentIsAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled;

  return (
    globalIsAllAnimationsDisabled === true ||
    parentIsAllAnimationsDisabled === true ||
    animation === 'disable-all'
  );
}
