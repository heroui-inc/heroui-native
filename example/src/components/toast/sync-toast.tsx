import Feather from '@expo/vector-icons/Feather';
import { useLingui } from '@lingui/react/macro';
import { Toast, type ToastComponentProps } from 'heroui-native';
import { View } from 'react-native';
import { withUniwind } from 'uniwind';

const StyledFeather = withUniwind(Feather);

type SyncToastProps = ToastComponentProps & {
  isLoading: boolean;
};

/**
 * Custom toast with a loading state. `Toast.Indicator` shows a spinner while
 * `isLoading` is set on the toast and the check icon afterwards.
 */
export const SyncToast = ({ isLoading, ...props }: SyncToastProps) => {
  const { t } = useLingui();

  return (
    <Toast
      variant={isLoading ? 'default' : 'success'}
      isLoading={isLoading}
      className="flex-row items-center gap-3"
      {...props}
    >
      <Toast.Indicator>
        <StyledFeather
          name="check-circle"
          size={18}
          className="text-success-soft-foreground"
        />
      </Toast.Indicator>
      <View className="flex-1">
        <Toast.Title>
          {isLoading ? t`Syncing library...` : t`Library synced`}
        </Toast.Title>
        <Toast.Description>
          {isLoading
            ? t`Uploading 1,024 photos`
            : t`1,024 photos are up to date`}
        </Toast.Description>
      </View>
      <Toast.Close />
    </Toast>
  );
};
