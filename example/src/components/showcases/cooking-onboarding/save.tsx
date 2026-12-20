import Feather from '@expo/vector-icons/Feather';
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

const StyledFeather = withUniwind(Feather);

type Props = {
  isOnboardingDone: boolean;
  popoverRef: RefObject<PopoverRootRef | null>;
  /** Called when the popover closes, by an outside press or from code */
  onClose?: () => void;
};

export const Save: FC<Props> = ({ isOnboardingDone, popoverRef, onClose }) => {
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
            className.buttonSecondarySquare,
            className.buttonSecondaryColors
          )}
          onPress={isOnboardingDone ? simulatePress : undefined}
          isIconOnly
        >
          <StyledFeather name="heart" size={16} className="text-foreground" />
        </Button>
      </Popover.Trigger>
      <Popover.Portal hostName={SHOWCASE_PORTAL_HOST}>
        <Popover.Content className={className.popoverContent}>
          <Popover.Arrow
            stroke={themeColorForeground}
            fill={themeColorForeground}
          />
          <AppText className={className.popoverText}>
            Save your favorite recipes to your collection
          </AppText>
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  );
};
