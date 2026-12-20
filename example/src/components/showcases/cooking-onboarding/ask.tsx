import Ionicons from '@expo/vector-icons/Ionicons';
import {
  Button,
  cn,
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

const StyledIonicons = withUniwind(Ionicons);

type Props = {
  isOnboardingDone: boolean;
  popoverRef: RefObject<PopoverRootRef | null>;
  /** Called when the popover closes, by an outside press or from code */
  onClose?: () => void;
};

export const Ask: FC<Props> = ({ isOnboardingDone, popoverRef, onClose }) => {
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
          variant="secondary"
          className={cn(
            className.buttonSecondaryLayout,
            className.buttonSecondaryColors
          )}
          onPress={isOnboardingDone ? simulatePress : undefined}
        >
          <StyledIonicons
            name="sparkles-sharp"
            size={14}
            className="text-orange-300"
          />
          <AppText className="text-lg text-foreground font-semibold">
            Ask
          </AppText>
        </Button>
      </Popover.Trigger>
      <Popover.Portal hostName={SHOWCASE_PORTAL_HOST}>
        <Popover.Content
          className={cn(className.popoverContent, 'w-[240px]')}
          placement="top"
        >
          <Popover.Arrow
            stroke={themeColorForeground}
            fill={themeColorForeground}
          />
          <AppText className={className.popoverText}>
            Chat with AI to get recipe suggestions and cooking tips
          </AppText>
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  );
};
