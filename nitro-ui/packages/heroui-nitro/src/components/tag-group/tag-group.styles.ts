import { tv } from '../../helpers/external/utils';

// Mirrors src/components/tag-group/tag-group.styles.ts
const root = tv({
  base: 'tag-group__root',
});

/** heroui-native also sets `width: 100%` and `alignItems: flex-start` on the list. */
const list = tv({
  base: 'tag-group__list w-full items-start',
});

const tag = tv({
  base: 'tag-group__tag',
  variants: {
    variant: {
      default: 'tag-group__tag--variant-default',
      surface: 'tag-group__tag--variant-surface',
    },
    size: {
      sm: 'tag-group__tag--size-sm',
      md: 'tag-group__tag--size-md',
      lg: 'tag-group__tag--size-lg',
    },
    isSelected: {
      true: 'tag-group__tag--is-selected',
    },
    // heroui-native uses `disabled:element-disabled`, driven by Pressable's `disabled` prop.
    isDisabled: {
      true: 'element-disabled',
    },
  },
  defaultVariants: { variant: 'default', size: 'md', isSelected: false, isDisabled: false },
});

const tagBackground = tv({
  base: 'tag-group__tag-background',
  variants: {
    size: {
      sm: 'tag-group__tag-background--size-sm',
      md: 'tag-group__tag-background--size-md',
      lg: 'tag-group__tag-background--size-lg',
    },
  },
  defaultVariants: { size: 'md' },
});

const tagLabel = tv({
  base: 'tag-group__tag-label',
  variants: {
    size: {
      sm: 'tag-group__tag-label--size-sm',
      md: 'tag-group__tag-label--size-md',
      lg: 'tag-group__tag-label--size-lg',
    },
    isSelected: {
      true: 'tag-group__tag-label--is-selected',
    },
  },
  defaultVariants: { size: 'md', isSelected: false },
});

const removeButton = tv({
  base: 'tag-group__remove-button',
});

export const tagGroupClassNames = { root, list, tag, tagBackground, tagLabel, removeButton };
