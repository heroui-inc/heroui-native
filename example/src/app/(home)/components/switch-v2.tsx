/* eslint-disable lingui/no-unlocalized-strings -- temporary playground for the v2 className-first animation spike, not user-facing */
import { Switch } from 'heroui-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { SwitchV2 } from '../../../../../src/components/switch/v2';
import { AppText } from '../../../components/app-text';
import { ScreenScrollView } from '../../../components/screen-scroll-view';

/**
 * EXPERIMENTAL: Switch v2, the className-first animation API.
 *
 * Each card shows the code that produces the switch next to it. Every visual
 * state is a class (`data-[selected=true]:...`); `animation` only sets timing
 * or turns motion off.
 */
export default function SwitchV2Screen() {
  return (
    <ScreenScrollView contentContainerClassName="gap-4 px-4 pb-10">
      <Intro />

      <Card
        title="v1 vs v2, default look"
        code={`<Switch />      // v1: useAnimatedStyle\n<SwitchV2 />    // v2: data attributes + CSS transitions`}
      >
        <Labeled label="v1">
          <Toggle>{(p) => <Switch {...p} />}</Toggle>
        </Labeled>
        <Labeled label="v2">
          <Toggle>{(p) => <SwitchV2 {...p} />}</Toggle>
        </Labeled>
      </Card>

      <Card
        title="Selected color"
        code={`<SwitchV2 className="data-[selected=true]:bg-success" />`}
      >
        <Toggle initial>
          {(p) => (
            <SwitchV2 {...p} className="data-[selected=true]:bg-success" />
          )}
        </Toggle>
      </Card>

      <Card
        title="Track and thumb colors per state"
        code={`<SwitchV2 className="bg-danger-soft data-[selected=true]:bg-warning">\n  <SwitchV2.Thumb className="bg-danger data-[selected=true]:bg-black" />\n</SwitchV2>`}
      >
        <Toggle>
          {(p) => (
            <SwitchV2
              {...p}
              className="bg-danger-soft data-[selected=true]:bg-warning"
            >
              <SwitchV2.Thumb className="bg-danger data-[selected=true]:bg-black" />
            </SwitchV2>
          )}
        </Toggle>
      </Card>

      <Card
        title="Timing"
        code={`<SwitchV2 animation={{ duration: 600, easing: 'ease-in-out' }}>\n  <SwitchV2.Thumb animation={{ duration: 600, easing: 'ease-in-out' }} />\n</SwitchV2>`}
      >
        <Toggle>
          {(p) => (
            <SwitchV2
              {...p}
              animation={{ duration: 600, easing: 'ease-in-out' }}
            >
              <SwitchV2.Thumb
                animation={{ duration: 600, easing: 'ease-in-out' }}
              />
            </SwitchV2>
          )}
        </Toggle>
      </Card>

      <Card
        title="Press feedback"
        code={`<SwitchV2 className="data-[pressed=true]:scale-90" />\n<SwitchV2 className="data-[pressed=true]:scale-100" /> // no press scale`}
      >
        <Toggle>
          {(p) => <SwitchV2 {...p} className="data-[pressed=true]:scale-90" />}
        </Toggle>
        <Toggle>
          {(p) => <SwitchV2 {...p} className="data-[pressed=true]:scale-100" />}
        </Toggle>
      </Card>

      <Card
        title="Turning motion off"
        code={`<SwitchV2 animation={false} />          // root only, thumb still moves\n<SwitchV2 animation="disable-all" />    // root and every part`}
      >
        <Labeled label="false">
          <Toggle>{(p) => <SwitchV2 {...p} animation={false} />}</Toggle>
        </Labeled>
        <Labeled label="disable-all">
          <Toggle>{(p) => <SwitchV2 {...p} animation="disable-all" />}</Toggle>
        </Labeled>
      </Card>

      <Card
        title="Custom size: travel adapts"
        code={`<SwitchV2 className="w-16 h-9">\n  <SwitchV2.Thumb className="w-9 h-7 start-1" />\n</SwitchV2>`}
      >
        <Toggle>
          {(p) => (
            <SwitchV2 {...p} className="w-16 h-9">
              <SwitchV2.Thumb className="w-9 h-7 start-1" />
            </SwitchV2>
          )}
        </Toggle>
      </Card>

      <Card
        title="Percentage size: measured path"
        code={`<SwitchV2 className="w-1/3 h-8">\n  <SwitchV2.Thumb className="w-1/2 h-6 start-1" />\n</SwitchV2>`}
      >
        <View className="flex-1">
          <Toggle initial>
            {(p) => (
              <SwitchV2 {...p} className="w-1/3 h-8">
                <SwitchV2.Thumb className="w-1/2 h-6 start-1" />
              </SwitchV2>
            )}
          </Toggle>
        </View>
      </Card>

      <Card title="Disabled" code={`<SwitchV2 isDisabled />`}>
        <SwitchV2 isDisabled />
        <SwitchV2 isDisabled isSelected />
      </Card>

      <BlockedJsCard />
    </ScreenScrollView>
  );
}

// --------------------------------------------------

/**
 * Toggles v1 and v2 together, then blocks the JS thread right after the
 * commit. State-driven motion that runs natively keeps moving; motion that
 * needs JS on every frame stalls.
 */
function BlockedJsCard() {
  const [isSelected, setIsSelected] = useState(false);
  const [blockMs, setBlockMs] = useState(500);
  const [mode, setMode] = useState<'after-commit' | 'mid-motion'>(
    'after-commit'
  );
  const skipFirst = useRef(true);
  const settingsRef = useRef({ blockMs, mode });
  settingsRef.current = { blockMs, mode };

  useEffect(() => {
    if (skipFirst.current) {
      skipFirst.current = false;
      return;
    }
    const busyWait = () => {
      const end = performance.now() + settingsRef.current.blockMs;
      while (performance.now() < end) {
        // busy-wait: nothing else runs on JS until it returns
      }
    };
    if (settingsRef.current.mode === 'after-commit') {
      // In the effect of the commit that changed the switches
      busyWait();
      return;
    }
    // 40 ms later, from a timer: the motion is already running and no
    // React commit is pending, like unrelated JS work during the animation
    const timer = setTimeout(busyWait, 40);
    return () => clearTimeout(timer);
  }, [isSelected]);

  return (
    <Card
      title="JS blocked during the toggle"
      code={
        mode === 'after-commit'
          ? `Toggle both, then block JS for ${blockMs} ms in the effect of that commit.`
          : `Toggle both, then block JS for ${blockMs} ms from a timer 40 ms later (no pending commit).`
      }
    >
      <View className="gap-3 flex-1">
        <View className="flex-row gap-6">
          <Labeled label="v1">
            <Switch isSelected={isSelected} />
          </Labeled>
          <Labeled label="v2">
            <SwitchV2 isSelected={isSelected} />
          </Labeled>
        </View>
        <View className="flex-row gap-2 flex-wrap">
          <PlainButton
            label="Toggle both"
            onPress={() => setIsSelected((v) => !v)}
          />
          {[300, 500, 1000].map((ms) => (
            <PlainButton
              key={ms}
              label={`${ms} ms`}
              isActive={blockMs === ms}
              onPress={() => setBlockMs(ms)}
            />
          ))}
        </View>
        <View className="flex-row gap-2 flex-wrap">
          <PlainButton
            label="After commit"
            isActive={mode === 'after-commit'}
            onPress={() => setMode('after-commit')}
          />
          <PlainButton
            label="Mid-motion"
            isActive={mode === 'mid-motion'}
            onPress={() => setMode('mid-motion')}
          />
        </View>
      </View>
    </Card>
  );
}

// --------------------------------------------------

function Toggle({
  initial = false,
  children,
}: {
  initial?: boolean;
  children: (props: {
    isSelected: boolean;
    onSelectedChange: (value: boolean) => void;
  }) => ReactNode;
}) {
  const [isSelected, setIsSelected] = useState(initial);
  return <>{children({ isSelected, onSelectedChange: setIsSelected })}</>;
}

function Card({
  title,
  code,
  children,
}: {
  title: string;
  code: string;
  children: ReactNode;
}) {
  return (
    <View className="rounded-3xl bg-surface p-4 gap-3">
      <AppText className="text-base font-semibold text-foreground">
        {title}
      </AppText>
      <View className="rounded-xl bg-surface-secondary p-3">
        <AppText className="text-xs text-muted font-mono">{code}</AppText>
      </View>
      <View className="flex-row items-center gap-6 min-h-10">{children}</View>
    </View>
  );
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="items-center gap-1.5">
      {children}
      <AppText className="text-xs text-muted">{label}</AppText>
    </View>
  );
}

function Intro() {
  return (
    <View className="gap-1 pt-2">
      <AppText className="text-sm text-muted">
        Every state is a data attribute (data-selected, data-pressed,
        data-disabled) and every look is a class. The animation prop only sets
        timing or turns motion off.
      </AppText>
    </View>
  );
}

/** Plain button with no animation, so it adds nothing to what we compare */
function PlainButton({
  label,
  onPress,
  isActive,
}: {
  label: string;
  onPress: () => void;
  isActive?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={
        isActive
          ? 'px-3 py-2 rounded-xl bg-accent'
          : 'px-3 py-2 rounded-xl bg-surface-secondary'
      }
    >
      <AppText
        className={
          isActive
            ? 'text-xs font-medium text-accent-foreground'
            : 'text-xs font-medium text-foreground'
        }
      >
        {label}
      </AppText>
    </Pressable>
  );
}
