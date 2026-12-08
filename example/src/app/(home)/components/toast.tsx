import Feather from '@expo/vector-icons/Feather';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useRouter } from 'expo-router';
import {
  Button,
  useThemeColor,
  useToast,
  type ToastComponentProps,
} from 'heroui-native';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { withUniwind } from 'uniwind';
import type { UsageVariant } from '../../../components/component-presentation/types';
import { UsageVariantFlatList } from '../../../components/component-presentation/usage-variant-flatlist';
import { CircleInfoFillIcon } from '../../../components/icons/circle-info-fill';
import { ShieldCheckIcon } from '../../../components/icons/shield-check';
import { ShieldExclamationIcon } from '../../../components/icons/shield-exclamation';
import { Logo } from '../../../components/logo';
import { AchievementToast } from '../../../components/toast/achievement-toast';
import {
  BlurToast,
  GlassToast,
  GradientToast,
  ImageToast,
  TranslucentToast,
} from '../../../components/toast/custom-background-toasts';
import { LoadingToast } from '../../../components/toast/loading-toast';
import {
  ProgressToast,
  useProgressState,
} from '../../../components/toast/progress-toast';
import { SyncToast } from '../../../components/toast/sync-toast';

const StyledFeather = withUniwind(Feather);

// ------------------------------------------------------------------------------

const DefaultVariantsContent = () => {
  const { t } = useLingui();
  const { toast } = useToast();
  const themeColorForeground = useThemeColor('foreground');

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'default',
            label: t`Join a team`,
            description: t`Junior Garcia sent you an invitation to join HeroUI team!`,
            icon: (
              <View className="mt-0.5">
                <Logo
                  themeColorForeground={themeColorForeground}
                  width={15}
                  height={20.77}
                />
              </View>
            ),
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        {t`Default toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'accent',
            label: t`You have 2 credits left`,
            description: t`Get a paid plan for more credits`,
            icon: (
              <View className="mt-0.5">
                <CircleInfoFillIcon
                  size={18}
                  colorClassName="accent-accent-soft-foreground"
                />
              </View>
            ),
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        {t`Accent toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'success',
            label: t`Plan upgraded`,
            description: t`You can continue using HeroUI Chat and more`,
            icon: (
              <View className="mt-0.5">
                <ShieldCheckIcon
                  size={20}
                  colorClassName="accent-success-soft-foreground"
                />
              </View>
            ),
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        {t`Success toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'warning',
            label: t`No credits left`,
            description: t`Upgrade to a paid plan to continue using HeroUI Chat`,
            icon: (
              <View className="mt-0.5">
                <ShieldExclamationIcon
                  size={20}
                  colorClassName="accent-warning-soft-foreground"
                />
              </View>
            ),
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        {t`Warning toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'danger',
            label: t`Storage is full`,
            description: t`Remove files to release space. I'm adding more text as usual but it's okay I guess I just want to see how it looks with a lot of information`,
            icon: (
              <StyledFeather
                name="hard-drive"
                size={16}
                className="text-danger-soft-foreground mt-[3px]"
              />
            ),
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        {t`Danger toast`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const PlacementVariantsContent = () => {
  const { t } = useLingui();
  const [isTopToastVisible, setIsTopToastVisible] = useState(false);
  const [isBottomToastVisible, setIsBottomToastVisible] = useState(false);

  const { toast } = useToast();

  const showTopToast = () =>
    toast.show({
      variant: 'success',
      placement: 'top',
      label: t`Plan upgraded`,
      description: t`You can continue using HeroUI Chat and more`,
      icon: (
        <View className="mt-0.5">
          <ShieldCheckIcon
            size={20}
            colorClassName="accent-success-soft-foreground"
          />
        </View>
      ),
      actionLabel: t`Close`,
      onActionPress: ({ hide }) => hide(),
    });

  const showBottomToast = () =>
    toast.show({
      variant: 'warning',
      placement: 'bottom',
      label: t`No credits left`,
      description: t`Upgrade to a paid plan to continue using HeroUI Chat`,
      icon: (
        <View className="mt-0.5">
          <ShieldExclamationIcon
            size={20}
            colorClassName="accent-warning-soft-foreground"
          />
        </View>
      ),
      actionLabel: t`Close`,
      onActionPress: ({ hide }) => hide(),
    });

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() => {
          setIsTopToastVisible(true);
          if (isBottomToastVisible) {
            toast.hide('all');
            setIsBottomToastVisible(false);
            setTimeout(() => {
              showTopToast();
            }, 300);
          }
          if (!isBottomToastVisible) {
            showTopToast();
          }
        }}
      >
        {t`Top toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() => {
          setIsBottomToastVisible(true);
          if (isTopToastVisible) {
            toast.hide('all');
            setIsTopToastVisible(false);
            setTimeout(() => {
              showBottomToast();
            }, 300);
          }
          if (!isTopToastVisible) {
            showBottomToast();
          }
        }}
      >
        {t`Bottom toast`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const DifferentContentSizesContent = () => {
  const { t } = useLingui();
  const { toast } = useToast();

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'default',
            label: t`New message`,
            description: t`Sarah sent you a message`,
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        {t`Small toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'success',
            label: t`Payment successful`,
            description: t`Your subscription has been renewed. You will be charged $9.99/month. Thank you for your continued support.`,
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        {t`Medium toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            variant: 'success',
            label: t`Backup completed`,
            description: t`All your files have been backed up to the cloud. You can now access them from any device. The backup includes 1,234 files totaling 2.5 GB. Your data is safe and secure. The next backup will run automatically in 24 hours.`,
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        {t`Large toast`}
      </Button>
      <Button variant="secondary" onPress={() => toast.expand()}>
        {t`Expand stack`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const KeyboardAvoidingContent = () => {
  const { t } = useLingui();
  const [isFocused, setIsFocused] = useState(false);

  const { toast } = useToast();

  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const themeColorForeground = useThemeColor('foreground');

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() => {
          toast.show({
            id: 'keyboard-avoiding-toast',
            variant: 'default',
            placement: 'bottom',
            duration: 'persistent',
            label: t`Join a team`,
            description: t`Junior Garcia sent you an invitation to join HeroUI team!`,
            icon: (
              <View className="mt-0.5">
                <Logo
                  themeColorForeground={themeColorForeground}
                  width={15}
                  height={20.77}
                />
              </View>
            ),
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(),
            onHide: () => {
              inputRef.current?.blur();
            },
          });
        }}
      >
        {t`Show toast`}
      </Button>
      <Button
        onPress={() => {
          if (isFocused) {
            inputRef.current?.blur();
          } else {
            inputRef.current?.focus();
          }
        }}
        variant="secondary"
      >
        {t`Toggle keyboard`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide toast`}
      </Button>
      <TextInput
        ref={inputRef}
        className="opacity-0 pointer-events-none"
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
    </View>
  );
};

// ------------------------------------------------------------------------------

const FromNativeModalContent = () => {
  const { t } = useLingui();
  const router = useRouter();

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() => router.push('/components/toast-native-modal')}
      >
        {t`Open modal`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const CustomToastsContent = () => {
  const { t } = useLingui();
  const { toast, isToastVisible } = useToast();
  const LOADING_TOAST_ID = 'loading-toast';
  const PROGRESS_TOAST_ID = 'progress-toast';
  const { setProgress, resetProgress } = useProgressState();

  /**
   * Simulates loading data (e.g., API call, file upload, etc.)
   * In a real app, this would be an actual async operation
   */
  const loadData = async (): Promise<void> => {
    /**
     * Simulate network delay or processing time
     */
    await new Promise((resolve) => setTimeout(resolve, 2000));
  };

  /**
   * Simulates file upload with progress updates
   * In a real app, this would be an actual upload operation with progress callbacks
   */
  const simulateUpload = async (): Promise<void> => {
    resetProgress();
    const totalSteps = 100;
    const stepDuration = 30; // milliseconds per step

    for (let i = 0; i <= totalSteps; i++) {
      await new Promise((resolve) => setTimeout(resolve, stepDuration));
      setProgress(i);
    }
  };

  const renderLoadingToast = useCallback((props: ToastComponentProps) => {
    return <LoadingToast {...props} isLoading />;
  }, []);

  const renderLoadedToast = useCallback((props: ToastComponentProps) => {
    return <LoadingToast {...props} isLoading={false} />;
  }, []);

  const renderProgressToast = useCallback((props: ToastComponentProps) => {
    return <ProgressToast {...props} />;
  }, []);

  const renderAchievementToast = useCallback((props: ToastComponentProps) => {
    return <AchievementToast {...props} />;
  }, []);

  /**
   * The toast follows the promise: the loading component while the data
   * loads, then the loaded component, which hides itself shortly after.
   * No `error` state is given, so the toast is hidden if loading fails.
   */
  const handleShowLoadingToast = () => {
    toast.promise(loadData, {
      id: LOADING_TOAST_ID,
      loading: { component: renderLoadingToast },
      success: { component: renderLoadedToast, duration: 750 },
    });
  };

  const handleShowProgressToast = async () => {
    /**
     * Reset progress and show toast
     */
    resetProgress();
    toast.show({
      id: PROGRESS_TOAST_ID,
      duration: 'persistent',
      component: renderProgressToast,
    });

    try {
      /**
       * Simulate the upload operation with progress updates
       */
      await simulateUpload();
    } catch (error) {
      /**
       * Handle errors if needed
       */
      console.error('Failed to upload:', error);
    }
  };

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() => {
          toast.show({
            id: 'achievement-toast',
            duration: 'persistent',
            component: renderAchievementToast,
          });
        }}
        isDisabled={isToastVisible}
      >
        {t`Achievement toast`}
      </Button>

      <Button
        variant="secondary"
        onPress={handleShowLoadingToast}
        isDisabled={isToastVisible}
      >
        {t`Load data`}
      </Button>

      <Button
        variant="secondary"
        onPress={handleShowProgressToast}
        isDisabled={isToastVisible}
      >
        {t`Start upload`}
      </Button>

      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const renderGradientToast = (props: ToastComponentProps) => (
  <GradientToast {...props} />
);

const renderImageToast = (props: ToastComponentProps) => (
  <ImageToast {...props} />
);

const renderBlurToast = (props: ToastComponentProps) => (
  <BlurToast {...props} />
);

const renderGlassToast = (props: ToastComponentProps) => (
  <GlassToast {...props} />
);

const renderTranslucentToast = (props: ToastComponentProps) => (
  <TranslucentToast {...props} />
);

const CustomBackgroundsContent = () => {
  const { t } = useLingui();
  const { toast } = useToast();

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            duration: 8000,
            component: renderGradientToast,
          })
        }
      >
        {t`Gradient toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            duration: 8000,
            component: renderImageToast,
          })
        }
      >
        {t`Image toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            duration: 8000,
            component: renderBlurToast,
          })
        }
      >
        {t`Blur toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            duration: 8000,
            component: renderGlassToast,
          })
        }
      >
        {t`Glass toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            duration: 8000,
            component: renderTranslucentToast,
          })
        }
      >
        {t`Translucent toast`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const UPDATE_TOAST_ID = 'update-toast';

const UpdatingContent = () => {
  const { t } = useLingui();
  const { toast } = useToast();

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            id: UPDATE_TOAST_ID,
            duration: 'persistent',
            label: t`Saving changes...`,
          })
        }
      >
        {t`Show saving toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.update(UPDATE_TOAST_ID, {
            variant: 'success',
            label: t`Changes saved`,
            description: t`All your changes are stored in the cloud and synced to your other devices.`,
            actionLabel: undefined,
            duration: 4000,
          })
        }
      >
        {t`Update to success`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.update(UPDATE_TOAST_ID, {
            variant: 'danger',
            label: t`Couldn't save`,
            description: undefined,
            actionLabel: t`Close`,
            onActionPress: ({ hide }) => hide(UPDATE_TOAST_ID),
            duration: 'persistent',
          })
        }
      >
        {t`Update to error`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            label: t`Another toast`,
            description: t`Shown in front of the saving toast`,
          })
        }
      >
        {t`Show another toast`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

/**
 * How long the simulated requests of the promise examples take
 */
const REQUEST_DELAY = 2500;

/**
 * Simulates saving: resolves with the number of synced files, or rejects
 */
const saveChanges = (isSuccessful: boolean) =>
  new Promise<{ fileCount: number }>((resolve, reject) => {
    setTimeout(() => {
      if (isSuccessful) {
        resolve({ fileCount: 12 });
      } else {
        reject(new Error('Network request failed'));
      }
    }, REQUEST_DELAY);
  });

const renderSyncingToast = (props: ToastComponentProps) => (
  <SyncToast {...props} isLoading />
);

const renderSyncedToast = (props: ToastComponentProps) => (
  <SyncToast {...props} isLoading={false} />
);

const PromiseContent = () => {
  const { t } = useLingui();
  const { toast } = useToast();

  /**
   * The toast shows the loading state while the promise is pending, then
   * the success or error state. Its duration starts counting when the
   * promise settles.
   */
  const save = (isSuccessful: boolean) => {
    const id = toast.promise(saveChanges(isSuccessful), {
      loading: t`Saving changes...`,
      success: ({ fileCount }) => ({
        label: t`Changes saved`,
        description: t`${fileCount} files are stored in the cloud.`,
        icon: (
          <View className="mt-0.5">
            <ShieldCheckIcon
              size={20}
              colorClassName="accent-success-soft-foreground"
            />
          </View>
        ),
      }),
      error: (error) => ({
        label: t`Couldn't save`,
        description: error instanceof Error ? error.message : undefined,
        actionLabel: t`Close`,
        onActionPress: ({ hide }) => hide(id),
        duration: 'persistent',
      }),
    });
  };

  /**
   * Every state can be a custom component
   */
  const sync = () =>
    toast.promise(saveChanges(true), {
      loading: { component: renderSyncingToast },
      success: { component: renderSyncedToast },
    });

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button variant="secondary" onPress={() => save(true)}>
        {t`Save changes`}
      </Button>
      <Button variant="secondary" onPress={() => save(false)}>
        {t`Save with an error`}
      </Button>
      <Button variant="secondary" onPress={sync}>
        {t`Custom components`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            label: t`Another toast`,
            description: t`Shown in front of the promise toast`,
          })
        }
      >
        {t`Show another toast`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const SwipeDirectionContent = () => {
  const { t } = useLingui();
  const { toast } = useToast();

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            label: t`Vertical swipe`,
            description: t`Swipe up to dismiss. This is the default.`,
            duration: 8000,
          })
        }
      >
        {t`Vertical (default)`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            swipeDirection: 'horizontal',
            label: t`Horizontal swipe`,
            description: t`Swipe left or right to dismiss.`,
            duration: 8000,
          })
        }
      >
        {t`Horizontal`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            swipeDirection: 'both',
            label: t`Swipe any way`,
            description: t`Swipe up, left or right to dismiss.`,
            duration: 8000,
          })
        }
      >
        {t`Both`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const PROGRESS_COUNTDOWN_TOAST_ID = 'countdown-toast';

const CountdownContent = () => {
  const { t } = useLingui();
  const { toast } = useToast();

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      {/* The bar follows the timer: hold the toast and it stops */}
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            id: PROGRESS_COUNTDOWN_TOAST_ID,
            hasProgress: true,
            duration: 6000,
            label: t`Message archived`,
            description: t`Hold the toast to stop the countdown.`,
            actionLabel: t`Undo`,
            onActionPress: ({ hide }) => hide(),
          })
        }
      >
        {t`Countdown toast (press again)`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            hasProgress: true,
            variant: 'success',
            duration: 6000,
            label: t`Plan upgraded`,
            description: t`You can continue using HeroUI Chat and more`,
          })
        }
      >
        {t`Success toast`}
      </Button>
      {/* No bar while loading; it starts when the promise settles */}
      <Button
        variant="secondary"
        onPress={() =>
          toast.promise(saveChanges(true), {
            loading: { label: t`Saving changes...`, hasProgress: true },
            success: { label: t`Changes saved`, hasProgress: true },
            duration: 6000,
          })
        }
      >
        {t`Promise toast`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const WIGGLE_TOAST_ID = 'wiggle-toast';

const WiggleContent = () => {
  const { t } = useLingui();
  const { toast } = useToast();

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      {/* Shown again with the same ID, the toast wiggles instead */}
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            id: WIGGLE_TOAST_ID,
            variant: 'warning',
            label: t`You are offline`,
            description: t`Changes will sync when you are back online.`,
          })
        }
      >
        {t`Show toast (press again)`}
      </Button>
      <Button variant="secondary" onPress={() => toast.wiggle(WIGGLE_TOAST_ID)}>
        {t`Wiggle toast`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            label: t`Another toast`,
            description: t`Shown in front of the offline toast`,
          })
        }
      >
        {t`Show another toast`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

/**
 * How long each step of the manual loading example takes
 */
const UPLOAD_STEP_DELAY = 1200;

const LoadingContent = () => {
  const { t } = useLingui();
  const { toast } = useToast();

  /**
   * A loading toast driven by hand, for work that is more than one promise.
   * The toast is not dismissed while `isLoading` is set; its duration starts
   * counting when `toast.update()` sets it back to `false`.
   */
  const upload = async () => {
    const totalFiles = 3;

    const id = toast.show({
      label: t`Uploading files...`,
      description: t`Preparing`,
      isLoading: true,
    });

    for (let file = 1; file <= totalFiles; file++) {
      await new Promise((resolve) => setTimeout(resolve, UPLOAD_STEP_DELAY));
      toast.update(id, { description: t`File ${file} of ${totalFiles}` });
    }

    await new Promise((resolve) => setTimeout(resolve, UPLOAD_STEP_DELAY));
    toast.update(id, {
      isLoading: false,
      variant: 'success',
      label: t`Upload complete`,
      description: t`${totalFiles} files uploaded`,
    });
  };

  return (
    <View className="flex-1 items-center justify-center px-5 gap-5">
      <Button variant="secondary" onPress={upload}>
        {t`Upload files`}
      </Button>
      <Button
        variant="secondary"
        onPress={() =>
          toast.show({
            label: t`Another toast`,
            description: t`Shown in front of the loading toast`,
          })
        }
      >
        {t`Show another toast`}
      </Button>
      <Button onPress={() => toast.hide('all')} variant="danger-soft">
        {t`Hide all toasts`}
      </Button>
    </View>
  );
};

// ------------------------------------------------------------------------------

const TOAST_VARIANTS_IOS: UsageVariant[] = [
  {
    value: 'default-variants',
    label: msg`Default variants`,
    content: <DefaultVariantsContent />,
  },
  {
    value: 'placement-variants',
    label: msg`Placement variants`,
    content: <PlacementVariantsContent />,
  },
  {
    value: 'different-content-sizes',
    label: msg`Different content sizes`,
    content: <DifferentContentSizesContent />,
  },
  {
    value: 'keyboard-avoiding',
    label: msg`Keyboard avoiding`,
    content: <KeyboardAvoidingContent />,
  },
  {
    value: 'from-native-modal',
    label: msg`From native modal`,
    content: <FromNativeModalContent />,
  },
  {
    value: 'custom-toasts',
    label: msg`Custom toasts`,
    content: <CustomToastsContent />,
  },
  {
    value: 'custom-backgrounds',
    label: msg`Custom backgrounds`,
    content: <CustomBackgroundsContent />,
  },
  {
    value: 'updating',
    label: msg`Updating`,
    content: <UpdatingContent />,
  },
  {
    value: 'promise',
    label: msg`Promise`,
    content: <PromiseContent />,
  },
  {
    value: 'loading',
    label: msg`Loading`,
    content: <LoadingContent />,
  },
  {
    value: 'wiggle',
    label: msg`Wiggle`,
    content: <WiggleContent />,
  },
  {
    value: 'swipe-direction',
    label: msg`Swipe direction`,
    content: <SwipeDirectionContent />,
  },
  {
    value: 'countdown',
    label: msg`Countdown`,
    content: <CountdownContent />,
  },
];

const TOAST_VARIANTS_ANDROID: UsageVariant[] = [
  {
    value: 'default-variants',
    label: msg`Default variants`,
    content: <DefaultVariantsContent />,
  },
  {
    value: 'placement-variants',
    label: msg`Placement variants`,
    content: <PlacementVariantsContent />,
  },
  {
    value: 'different-content-sizes',
    label: msg`Different content sizes`,
    content: <DifferentContentSizesContent />,
  },
  {
    value: 'keyboard-avoiding',
    label: msg`Keyboard avoiding`,
    content: <KeyboardAvoidingContent />,
  },
  {
    value: 'custom-toasts',
    label: msg`Custom toasts`,
    content: <CustomToastsContent />,
  },
  {
    value: 'custom-backgrounds',
    label: msg`Custom backgrounds`,
    content: <CustomBackgroundsContent />,
  },
  {
    value: 'updating',
    label: msg`Updating`,
    content: <UpdatingContent />,
  },
  {
    value: 'promise',
    label: msg`Promise`,
    content: <PromiseContent />,
  },
  {
    value: 'loading',
    label: msg`Loading`,
    content: <LoadingContent />,
  },
  {
    value: 'wiggle',
    label: msg`Wiggle`,
    content: <WiggleContent />,
  },
  {
    value: 'swipe-direction',
    label: msg`Swipe direction`,
    content: <SwipeDirectionContent />,
  },
  {
    value: 'countdown',
    label: msg`Countdown`,
    content: <CountdownContent />,
  },
];

export default function ToastScreen() {
  return (
    <UsageVariantFlatList
      data={Platform.OS === 'ios' ? TOAST_VARIANTS_IOS : TOAST_VARIANTS_ANDROID}
    />
  );
}
