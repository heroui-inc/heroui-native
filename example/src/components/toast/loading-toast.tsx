import Feather from '@expo/vector-icons/Feather';
import { useLingui } from '@lingui/react/macro';
import { cn, Toast, type ToastComponentProps } from 'heroui-native';
import { View } from 'react-native';
import { LinearTransition } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

const StyledFeather = withUniwind(Feather);

type LoadingToastProps = ToastComponentProps & {
  /**
   * Whether the data is still loading. The toast is shown with `true` and
   * switched to `false` with `toast.update()` when loading completes.
   */
  isLoading: boolean;
};

/**
 * Loading toast that shows "Loading..." with a spinner and switches to
 * "Loaded successfully" with a check icon. `Toast.Indicator` shows the
 * spinner while `isLoading` is set on the toast and the icon afterwards.
 */
export const LoadingToast = ({ isLoading, ...props }: LoadingToastProps) => {
  const { t } = useLingui();

  return (
    <Toast
      // @ts-ignore
      layout={LinearTransition.springify().mass(2)}
      isLoading={isLoading}
      className={cn(
        'mx-auto flex-row gap-3 rounded-full p-2',
        isLoading ? 'w-[130px]' : 'w-[200px]'
      )}
      isSwipeable={false}
      {...props}
    >
      <View className="flex-1 flex-row items-center gap-2">
        <Toast.Indicator
          className={cn(
            'size-7 items-center justify-center rounded-full',
            isLoading ? 'bg-muted/10' : 'bg-success/10'
          )}
        >
          <StyledFeather name="check" size={18} className="text-success" />
        </Toast.Indicator>
        <Toast.Title
          className={cn(
            'text-sm',
            isLoading ? 'text-muted/75' : 'text-success'
          )}
          maxFontSizeMultiplier={1}
        >
          {isLoading ? t`Loading...` : t`Loaded successfully`}
        </Toast.Title>
      </View>
    </Toast>
  );
};
