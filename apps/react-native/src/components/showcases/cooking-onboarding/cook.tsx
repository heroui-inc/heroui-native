import AntDesign from '@expo/vector-icons/AntDesign';
import {
  Button,
  Popover,
  useThemeColor,
  type PopoverRootRef,
} from 'heroui-native';
import { type FC, type RefObject } from 'react';
import { withUniwind } from 'uniwind';
import { simulatePress } from '../../../helpers/utils/simulate-press';
import { AppText } from '../../app-text';
import { SHOWCASE_PORTAL_HOST } from '../../showcase-ltr-scope';
import { className } from './styles';

const StyledAntDesign = withUniwind(AntDesign);

type Props = {
  isOnboardingDone: boolean;
  popoverRef: RefObject<PopoverRootRef | null>;
  /** Called when the popover closes, by an outside press or from code */
  onClose?: () => void;
};

export const Cook: FC<Props> = ({ isOnboardingDone, popoverRef, onClose }) => {
  const themeColorForeground = useThemeColor('foreground');

  return (
    <Popover
      ref={popoverRef}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose?.();
      }}
    >
      <Popover.Trigger>
        <Button
          feedbackVariant="scale"
          className="h-12 px-4 rounded-[14px] flex-row items-center gap-1 bg-orange-300"
          onPress={isOnboardingDone ? simulatePress : undefined}
        >
          <StyledAntDesign name="fire" size={16} className="text-black" />
          <AppText className="text-lg text-black font-semibold">Cook</AppText>
        </Button>
      </Popover.Trigger>
      <Popover.Portal hostName={SHOWCASE_PORTAL_HOST}>
        <Popover.Content className={className.popoverContent} placement="top">
          <Popover.Arrow
            stroke={themeColorForeground}
            fill={themeColorForeground}
          />
          <AppText className={className.popoverText}>
            Start cooking with step-by-step instructions
          </AppText>
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  );
};
