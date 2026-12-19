import {
  Button,
  ScrollShadow,
  Select,
  useSelect,
  useThemeColor,
} from 'heroui-native';
import { type FC, memo, useEffect, useMemo, useRef } from 'react';
import { FlatList } from 'react-native';

type SelectOption = {
  value: string;
  label: string;
};
/* eslint-disable lingui/no-unlocalized-strings -- Place names are proper nouns
   kept in their endonym form. */
const US_STATES: SelectOption[] = [
  { value: 'CA', label: 'California' },
  { value: 'NY', label: 'New York' },
  { value: 'TX', label: 'Texas' },
  { value: 'FL', label: 'Florida' },
  { value: 'IL', label: 'Illinois' },
  { value: 'PA', label: 'Pennsylvania' },
  { value: 'OH', label: 'Ohio' },
  { value: 'GA', label: 'Georgia' },
  { value: 'NC', label: 'North Carolina' },
];
/* eslint-enable lingui/no-unlocalized-strings */

const ITEM_HEIGHT = 44;

type PlacementContentListProps = {
  valueIndex: number;
};

const PlacementContentList: FC<PlacementContentListProps> = memo(
  ({ valueIndex }) => {
    const themeColorOverlay = useThemeColor('overlay');

    const listRef = useRef<FlatList>(null);

    useEffect(() => {
      if (valueIndex === 0) {
        setTimeout(() => {
          listRef.current?.scrollToIndex({
            index: 1,
            animated: true,
            viewPosition: 0.5,
          });
        }, 0);
        return;
      }
      setTimeout(() => {
        listRef.current?.scrollToIndex({
          index: valueIndex,
          animated: true,
          viewPosition: 0.5,
        });
      }, 0);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <ScrollShadow color={themeColorOverlay}>
        <FlatList
          ref={listRef}
          data={US_STATES}
          getItemLayout={(_, index) => ({
            length: ITEM_HEIGHT,
            offset: ITEM_HEIGHT * index,
            index,
          })}
          initialScrollIndex={valueIndex}
          renderItem={({ item }) => (
            <Select.Item
              key={item.value}
              value={item.value}
              label={item.label}
              className="py-0"
              style={{
                height: ITEM_HEIGHT,
              }}
            >
              <Select.ItemLabel maxFontSizeMultiplier={1} />
              <Select.ItemIndicator />
            </Select.Item>
          )}
        />
      </ScrollShadow>
    );
  }
);

const PlacementContent = () => {
  const { value } = useSelect();
  const selectedValue = (Array.isArray(value) ? value[0] : value)?.value;

  const valueIndex = useMemo(
    () => US_STATES.findIndex((item) => item.value === (selectedValue ?? 'CA')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return <PlacementContentList valueIndex={valueIndex} />;
};

type Props = {
  placeholder: string;
  placement: 'top' | 'bottom' | 'left' | 'right';
};

export const PlacementSelect: FC<Props> = ({ placeholder, placement }) => {
  return (
    <Select>
      <Select.Trigger
        variant="unstyled"
        render={<Button variant="secondary" className="w-32" />}
      >
        <Select.Value
          placeholder={placeholder}
          numberOfLines={1}
          className="text-accent"
          maxFontSizeMultiplier={1}
        />
      </Select.Trigger>
      <Select.Portal>
        <Select.Overlay />
        <Select.Content
          presentation="popover"
          width={200}
          placement={placement}
          className="h-[150px]"
          // The list is this example's own FlatList
          isScrollable={false}
        >
          <PlacementContent />
        </Select.Content>
      </Select.Portal>
    </Select>
  );
};
