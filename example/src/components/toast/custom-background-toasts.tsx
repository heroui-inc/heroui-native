import Feather from '@expo/vector-icons/Feather';
import { useLingui } from '@lingui/react/macro';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { Toast, type ToastComponentProps } from 'heroui-native';
import { Image, StyleSheet, View } from 'react-native';

/**
 * Short toast on an opaque gradient. The row layout is set on the toast root.
 */
export const GradientToast = (props: ToastComponentProps) => {
  const { t } = useLingui();

  return (
    <Toast
      className="flex-row items-center gap-3"
      background={
        <Toast.Background>
          <LinearGradient
            colors={['#7c3aed', '#db2777', '#f97316']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </Toast.Background>
      }
      {...props}
    >
      <Feather name="zap" size={18} color="white" />
      <View className="flex-1">
        <Toast.Title className="text-white">{t`Gradient toast`}</Toast.Title>
        <Toast.Description className="text-white/80">
          {t`Short content on a gradient`}
        </Toast.Description>
      </View>
      <Toast.Close iconProps={{ color: 'white' }} />
    </Toast>
  );
};

/**
 * Medium toast on an image with a dark scrim.
 */
export const ImageToast = (props: ToastComponentProps) => {
  const { t } = useLingui();

  return (
    <Toast
      background={
        <Toast.Background>
          <Image
            source={require('../../../assets/images/pancakes.jpg')}
            resizeMode="cover"
            style={[StyleSheet.absoluteFill, styles.image]}
          />
          <View className="absolute inset-0 bg-black/45" />
        </Toast.Background>
      }
      {...props}
    >
      <Toast.Title className="text-white">{t`Image toast`}</Toast.Title>
      <Toast.Description className="text-white/85">
        {t`Breakfast is ready. This toast is a bit taller than the gradient one, so the stack has to adapt its height when it moves behind a shorter toast.`}
      </Toast.Description>
      <Toast.Close
        className="absolute top-2 right-2"
        iconProps={{ color: 'white' }}
      />
    </Toast>
  );
};

/**
 * Tall toast on a blur layer. The root is transparent, so the app shows
 * through the toast.
 */
export const BlurToast = (props: ToastComponentProps) => {
  const { t } = useLingui();

  return (
    <Toast
      className="bg-transparent border border-white/30"
      background={
        <Toast.Background>
          <BlurView
            intensity={60}
            tint="systemMaterial"
            style={StyleSheet.absoluteFill}
          />
        </Toast.Background>
      }
      {...props}
    >
      <View className="flex-row items-center gap-2">
        <Feather name="droplet" size={16} color="#0ea5e9" />
        <Toast.Title>{t`Blur toast`}</Toast.Title>
      </View>
      <Toast.Description className="text-foreground/80 mt-1">
        {t`A translucent toast with a blur layer behind its content. It is the tallest of the four, with enough text to wrap onto several lines, so shorter toasts in front of it cut its content off. The content fades out in the stack and only the blurred surface stays.`}
      </Toast.Description>
      <Toast.Action
        className="mt-3 self-start"
        onPress={() => props.hide(props.id)}
      >
        {t`Got it`}
      </Toast.Action>
    </Toast>
  );
};

/**
 * Toast on a translucent color with no blur.
 */
export const TranslucentToast = (props: ToastComponentProps) => {
  const { t } = useLingui();

  return (
    <Toast className="bg-sky-500/85 border border-sky-500" {...props}>
      <Toast.Title className="text-white">{t`Translucent toast`}</Toast.Title>
      <Toast.Description className="text-white/85">
        {t`A slightly transparent color, set on the toast root.`}
      </Toast.Description>
    </Toast>
  );
};

/**
 * Toast on a Liquid Glass surface (iOS 26+). Falls back to a blur layer
 * where Liquid Glass is not available.
 */
export const GlassToast = (props: ToastComponentProps) => {
  const { t } = useLingui();

  return (
    <Toast
      className="flex-row items-center gap-3 bg-transparent shadow-none"
      background={
        <Toast.Background>
          {isLiquidGlassAvailable() ? (
            <GlassView
              glassEffectStyle="regular"
              style={[StyleSheet.absoluteFill, styles.glass]}
            />
          ) : (
            <BlurView
              intensity={60}
              tint="systemMaterial"
              style={StyleSheet.absoluteFill}
            />
          )}
        </Toast.Background>
      }
      {...props}
    >
      <Feather name="layers" size={18} color="#0ea5e9" />
      <View className="flex-1">
        <Toast.Title>{t`Glass toast`}</Toast.Title>
        <Toast.Description className="text-foreground/80">
          {t`Liquid Glass behind the content, with a medium amount of text.`}
        </Toast.Description>
      </View>
      <Toast.Close />
    </Toast>
  );
};

const styles = StyleSheet.create({
  glass: {
    borderRadius: 24,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
