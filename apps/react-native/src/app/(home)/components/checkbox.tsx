import { Ionicons } from '@expo/vector-icons';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import {
  Checkbox,
  ControlField,
  Description,
  Label,
  Separator,
  Surface,
} from 'heroui-native';
import React from 'react';
import { View } from 'react-native';
import Animated, {
  FadeInLeft,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  ZoomIn,
  type SharedValue,
} from 'react-native-reanimated';
import { withUniwind } from 'uniwind';
import { AppText } from '../../../components/app-text';
import type { UsageVariant } from '../../../components/component-presentation/types';
import { UsageVariantFlatList } from '../../../components/component-presentation/usage-variant-flatlist';

const AnimatedView = Animated.createAnimatedComponent(View);
const StyleAnimatedView = withUniwind(Animated.View);
const StyledIonicons = withUniwind(Ionicons);
const StyledFontAwesome = withUniwind(FontAwesome);

interface CheckboxFieldProps {
  isSelected: boolean;
  onSelectedChange: (value: boolean) => void;
  title: string;
  description: string;
}

const CheckboxField: React.FC<CheckboxFieldProps> = ({
  isSelected,
  onSelectedChange,
  title,
  description,
}) => {
  return (
    <ControlField
      isSelected={isSelected}
      onSelectedChange={onSelectedChange}
      className="items-start"
    >
      <ControlField.Indicator>
        <Checkbox variant="secondary" className="mt-0.5" />
      </ControlField.Indicator>
      <View className="flex-1">
        <Label className="text-lg">
          <Label.Text maxFontSizeMultiplier={1.2}>{title}</Label.Text>
        </Label>
        <Description className="text-base" maxFontSizeMultiplier={1.2}>
          {description}
        </Description>
      </View>
    </ControlField>
  );
};

const BasicUsage = () => {
  const { t } = useLingui();
  const [fields, setFields] = React.useState({
    newsletter: true,
    marketing: false,
    terms: false,
  });

  const fieldConfigs: Record<
    keyof typeof fields,
    { title: string; description: string }
  > = {
    newsletter: {
      title: t`Subscribe to newsletter`,
      description: t`Get weekly updates about new features and tips`,
    },
    marketing: {
      title: t`Marketing communications`,
      description: t`Receive promotional emails and special offers`,
    },
    terms: {
      title: t`Accept terms and conditions`,
      description: t`Agree to our Terms of Service and Privacy Policy`,
    },
  };

  const handleFieldChange = (key: keyof typeof fields) => (value: boolean) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const fieldKeys = Object.keys(fields) as Array<keyof typeof fields>;

  return (
    <View className="flex-1 items-center justify-center px-5">
      <Surface className="py-5 w-full">
        {fieldKeys.map((key, index) => (
          <React.Fragment key={key}>
            {index > 0 && <Separator className="my-4" />}
            <CheckboxField
              isSelected={fields[key]}
              onSelectedChange={handleFieldChange(key)}
              title={fieldConfigs[key].title}
              description={fieldConfigs[key].description}
            />
          </React.Fragment>
        ))}
      </Surface>
    </View>
  );
};

// ------------------------------------------------------------------------------

const StatesContent = () => {
  const { t } = useLingui();
  const [defaultState, setDefaultState] = React.useState(true);
  const [invalid, setInvalid] = React.useState(true);
  const [disabled, setDisabled] = React.useState(true);

  return (
    <View className="flex-1 px-5 items-center justify-center">
      <View className="flex-row gap-8">
        <View className="items-center gap-2">
          <Checkbox
            isSelected={defaultState}
            onSelectedChange={setDefaultState}
          />
          <AppText className="text-xs text-muted">{t`Default`}</AppText>
        </View>
        <View className="items-center gap-2">
          <Checkbox
            isSelected={invalid}
            onSelectedChange={setInvalid}
            isInvalid
          />
          <AppText className="text-xs text-muted">{t`Invalid`}</AppText>
        </View>
        <View className="items-center gap-2">
          <Checkbox
            isSelected={disabled}
            onSelectedChange={setDisabled}
            isDisabled
          />
          <AppText className="text-xs text-muted">{t`Disabled`}</AppText>
        </View>
      </View>
    </View>
  );
};

// ------------------------------------------------------------------------------

const AnimatedCustomIndicator = ({
  isSelected,
  isPressed,
}: {
  isSelected: boolean | undefined;
  isPressed: SharedValue<boolean>;
}) => {
  const animatedStyle = useAnimatedStyle(() => {
    return {
      top: withTiming(isPressed.get() ? 0 : 3, { duration: 100 }),
      start: withTiming(isPressed.get() ? 0 : 3, { duration: 100 }),
      end: withTiming(isPressed.get() ? 0 : -3, { duration: 100 }),
      bottom: withTiming(isPressed.get() ? 0 : -3, { duration: 100 }),
    };
  });

  return (
    <StyleAnimatedView
      className="aspect-square items-center justify-center bg-pink-400 rounded-sm"
      style={animatedStyle}
    >
      {isSelected ? (
        <Animated.View
          key="selected"
          entering={ZoomIn.withInitialValues({
            transform: [{ scale: 0.5 }],
          })}
        >
          <StyledFontAwesome
            name="check"
            size={14}
            className="text-white mb-[1px]"
          />
        </Animated.View>
      ) : (
        <Animated.View
          key="unselected"
          entering={ZoomIn.withInitialValues({
            transform: [{ scale: 0.5 }],
          })}
        >
          <StyledFontAwesome
            name="times"
            size={16}
            className="text-white mb-0.5"
          />
        </Animated.View>
      )}
    </StyleAnimatedView>
  );
};

const CustomStylesContent = () => {
  const [customBackground, setCustomBackground] = React.useState(true);
  const [customIndicator, setCustomIndicator] = React.useState(true);
  const [customBoth, setCustomBoth] = React.useState(true);

  const isPressed = useSharedValue(false);

  const handlePressIn = () => {
    isPressed.set(true);
  };

  const handlePressOut = () => {
    isPressed.set(false);
  };

  return (
    <View className="flex-1 px-5 items-center justify-center gap-12">
      <Checkbox
        isSelected={customIndicator}
        onSelectedChange={setCustomIndicator}
        className="size-6 rounded-full bg-yellow-400 overflow-visible"
      >
        {/* The slide and lift are classes on the states; the check draws slower */}
        <Checkbox.Indicator
          className="bg-transparent -translate-x-[3px] -translate-y-0.5 data-[selected=true]:translate-x-[3px]"
          animation={{ check: { duration: 350 } }}
          iconProps={{
            size: 32,
            strokeWidth: 1.5,
            color: 'blue',
          }}
        />
      </Checkbox>

      <Checkbox
        isSelected={customBackground}
        onSelectedChange={setCustomBackground}
        className="size-8 rounded-sm bg-indigo-800 overflow-visible"
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        animation={false}
      >
        {({ isSelected }) => (
          <AnimatedCustomIndicator
            isSelected={isSelected}
            isPressed={isPressed}
          />
        )}
      </Checkbox>

      <Checkbox
        isSelected={customBoth}
        onSelectedChange={setCustomBoth}
        className="size-12 rounded-full bg-slate-200"
      >
        {({ isSelected }) => {
          return isSelected ? (
            <AnimatedView
              key="sunny"
              entering={FadeInLeft.springify()}
              className="absolute inset-0 items-center justify-center rounded-full bg-slate-200"
            >
              <Animated.View entering={ZoomIn.springify()}>
                <StyledIonicons
                  name="sunny"
                  size={24}
                  className="text-slate-800"
                />
              </Animated.View>
            </AnimatedView>
          ) : (
            <AnimatedView
              key="moon"
              entering={FadeInRight.springify()}
              className="absolute inset-0 items-center justify-center rounded-full bg-slate-800"
            >
              <Animated.View entering={ZoomIn.springify()}>
                <StyledIonicons
                  name="moon"
                  size={20}
                  className="text-slate-200"
                />
              </Animated.View>
            </AnimatedView>
          );
        }}
      </Checkbox>
    </View>
  );
};

// ------------------------------------------------------------------------------

const CHECKBOX_VARIANTS: UsageVariant[] = [
  {
    value: 'basic-usage',
    label: msg`Basic usage`,
    content: <BasicUsage />,
  },
  {
    value: 'states',
    label: msg`States`,
    content: <StatesContent />,
  },
  {
    value: 'custom-styles',
    label: msg`Custom styles`,
    content: <CustomStylesContent />,
  },
];

export default function CheckboxScreen() {
  return <UsageVariantFlatList data={CHECKBOX_VARIANTS} />;
}
