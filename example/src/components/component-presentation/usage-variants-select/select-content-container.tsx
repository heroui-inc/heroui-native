import { Select } from 'heroui-native';
import { type FC, type PropsWithChildren } from 'react';

export const SelectContentContainer: FC<PropsWithChildren> = ({ children }) => {
  return (
    <Select.Content
      className="size-full p-0 border-0 bg-transparent gap-2"
      animation={{ exiting: { duration: 150, easing: 'ease-out' } }}
      dialogProps={{
        classNames: { wrapper: 'p-0 justify-start' },
        isSwipeable: false,
      }}
    >
      {children}
    </Select.Content>
  );
};
