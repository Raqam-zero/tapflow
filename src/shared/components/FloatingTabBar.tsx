import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import {
  History,
  Home,
  Layers,
  Pause,
  Play,
  Plus,
  Settings,
  Square,
} from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { automationEngine } from '@/shared/services/automationEngine';
import { useRecorderStore } from '@/shared/store/useRecorderStore';

type TabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

export const FLOATING_TAB_BAR_HEIGHT = 66;

export function useFloatingFooterOffset(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 12) + FLOATING_TAB_BAR_HEIGHT + 36;
}

interface TabSlotProps {
  label: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  icon: (color: string) => React.ReactNode;
}

function TabSlot({ label, focused, onPress, onLongPress, icon }: TabSlotProps) {
  const tokens = useDesignTokens();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const color = focused ? tokens.accentInk : tokens.ink;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPressIn={() => {
        scale.set(withSpring(0.92, { damping: 16, stiffness: 320 }));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { damping: 16, stiffness: 320 }));
      }}
      onPress={onPress}
      onLongPress={onLongPress}
      className="flex-1 items-center justify-center h-full"
    >
      <Animated.View style={animatedStyle} className="items-center justify-center gap-0.5">
        {icon(color)}
        <Text
          numberOfLines={1}
          className={`text-[11px] font-medium ${
            focused ? 'text-accent-ink' : 'text-ink-secondary'
          }`}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function FloatingTabBar({
  state,
  emitter,
  navigateToTab,
}: TabBarProps) {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const playback = useRecorderStore((s) => s.playback);
  const recordingState = useRecorderStore((s) => s.recordingState);
  const draftCount = useRecorderStore((s) => s.draftActions.length);
  const openRecorder = useRecorderStore((s) => s.openRecorder);
  const plusScale = useSharedValue(1);

  const plusStyle = useAnimatedStyle(() => ({
    transform: [{ scale: plusScale.value }],
  }));

  const routes = state.routes;
  const firstHalf = routes.slice(0, 2);
  const secondHalf = routes.slice(2);
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';

  const getTabLabel = (name: string) => {
    switch (name) {
      case 'index':
        return t('tabs.home');
      case 'flows':
        return t('tabs.flows');
      case 'runs':
        return t('tabs.runs');
      case 'settings':
        return t('tabs.settings');
      default:
        return name;
    }
  };

  const renderIcon = (name: string, color: string) => {
    switch (name) {
      case 'index':
        return <Home size={22} color={color} strokeWidth={2.1} />;
      case 'flows':
        return <Layers size={22} color={color} strokeWidth={2.1} />;
      case 'runs':
        return <History size={22} color={color} strokeWidth={2.1} />;
      case 'settings':
        return <Settings size={22} color={color} strokeWidth={2.1} />;
      default:
        return <Home size={22} color={color} strokeWidth={2.1} />;
    }
  };

  const renderSlot = (route: (typeof routes)[number]) => {
    const idx = routes.findIndex((r) => r.key === route.key);
    const focused = state.index === idx;

    return (
      <TabSlot
        key={route.key}
        label={getTabLabel(route.name)}
        focused={focused}
        icon={(color) => renderIcon(route.name, color)}
        onPress={() => {
          if (Platform.OS !== 'web') {
            void Haptics.selectionAsync();
          }
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        }}
        onLongPress={() => {
          emitter.emit({ type: 'tabLongPress', target: route.key });
        }}
      />
    );
  };

  const handleOpenRecorder = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    openRecorder();
  };

  const showLiveStatus = playback.status !== 'idle' || recordingState !== 'idle';

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { bottom: Math.max(insets.bottom, 12) + 8 }]}
    >
      {showLiveStatus ? (
        <View
          className={`mb-3 px-3.5 py-2 rounded-full bg-elevated border border-border-strong ${rowDir} items-center justify-between`}
          style={tokens.isDark ? styles.darkShadow : styles.lightShadow}
        >
          {recordingState !== 'idle' ? (
            <>
              <Pressable
                onPress={handleOpenRecorder}
                className={`${rowDir} items-center gap-2 flex-1`}
              >
                <View className="w-2.5 h-2.5 rounded-full bg-danger" />
                <Text className="text-[13px] font-semibold text-ink">
                  {t('recorder.stepsCaptured', { count: draftCount })}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleOpenRecorder}
                className="px-3 py-1 rounded-full bg-accent"
              >
                <Text className="text-[12px] font-semibold text-on-accent">
                  {t('recorder.saveSubmit')}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <View className={`${rowDir} items-center gap-2 flex-1 mx-2`}>
                <View className="w-2.5 h-2.5 rounded-full bg-accent-stroke" />
                <Text
                  numberOfLines={1}
                  className={`text-[13px] font-semibold text-ink flex-1 ${
                    isRTL ? 'text-right' : 'text-left'
                  }`}
                >
                  {playback.status === 'countdown'
                    ? t('detail.startingIn', { seconds: playback.countdownRemaining })
                    : `${playback.flowName} · ${playback.currentStepIndex + 1}/${playback.totalSteps}`}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                {playback.status === 'playing' || playback.status === 'paused' ? (
                  <Pressable
                    onPress={() =>
                      playback.status === 'paused'
                        ? void automationEngine.resumePlayback()
                        : void automationEngine.pausePlayback()
                    }
                    className="w-8 h-8 rounded-full bg-well items-center justify-center"
                  >
                    {playback.status === 'paused' ? (
                      <Play size={14} color={tokens.accentInk} fill={tokens.accentInk} />
                    ) : (
                      <Pause size={14} color={tokens.ink} />
                    )}
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => void automationEngine.stopPlayback()}
                  className="w-8 h-8 rounded-full bg-danger items-center justify-center"
                >
                  <Square size={12} color={tokens.onDanger} fill={tokens.onDanger} />
                </Pressable>
              </View>
            </>
          )}
        </View>
      ) : null}

      <View
        className={`${rowDir} items-center px-2 rounded-[30px] border border-floating-border bg-floating`}
        style={[styles.dock, tokens.isDark ? styles.darkShadow : styles.lightShadow]}
      >
        {firstHalf.map(renderSlot)}

        <View className="w-[68px] items-center justify-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('recorder.title')}
            onPressIn={() => {
              plusScale.set(withSpring(0.9, { damping: 14, stiffness: 340 }));
            }}
            onPressOut={() => {
              plusScale.set(withSpring(1, { damping: 14, stiffness: 340 }));
            }}
            onPress={handleOpenRecorder}
          >
            <Animated.View
              style={[
                plusStyle,
                styles.centerPlus,
                {
                  backgroundColor:
                    recordingState !== 'idle' ? tokens.danger : tokens.accent,
                  shadowColor:
                    recordingState !== 'idle' ? tokens.danger : tokens.accent,
                },
              ]}
              className="items-center justify-center rounded-full"
            >
              <Plus
                size={28}
                color={recordingState !== 'idle' ? tokens.onDanger : tokens.onAccent}
                strokeWidth={2.6}
              />
            </Animated.View>
          </Pressable>
        </View>

        {secondHalf.map(renderSlot)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 30,
  },
  dock: {
    height: FLOATING_TAB_BAR_HEIGHT,
  },
  centerPlus: {
    width: 60,
    height: 60,
    marginTop: -22,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 10,
  },
  lightShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 10,
  },
  darkShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.55,
    shadowRadius: 22,
    elevation: 12,
  },
});
