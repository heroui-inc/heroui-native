import { tv } from '../../helpers/external/utils';

// Mirrors src/components/switch/switch.styles.ts
const root = tv({
  base: 'switch__root',
  variants: {
    // heroui-native uses `disabled:element-disabled`, driven by Pressable's `disabled` prop.
    isDisabled: { true: 'element-disabled', false: '' },
  },
  defaultVariants: { isDisabled: false },
});

/**
 * The thumb's position and color are animated on the native view, so `left`/`translate` and
 * background classes have no effect. Use the thumb's `animation` prop to change them.
 */
const thumb = tv({ base: 'switch__thumb' });

// The bridge doesn't apply logical insets (`inset-inline-start/end`) yet, so these add physical ones.
const startContent = tv({ base: 'switch__start-content left-[2px]' });
const endContent = tv({ base: 'switch__end-content right-[2px]' });

export const switchClassNames = { root, thumb, startContent, endContent };
