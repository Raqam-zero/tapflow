import * as Haptics from 'expo-haptics';
import { router, Tabs } from 'expo-router';
import {
  Activity,
  CircleDot,
  Home,
  Layers,
  Pause,
  Play,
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
import { useDesignTokens } from '@/constants/theme';
import { automationEngine } from '@/services/automationEngine';
import { useRecorderStore } from '@/store/useRecorderStore';

type FloatingTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

export const FLOATING_TAB_BAR_HEIGHT = 68;

export function useFloatingFooterOffset(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 12) + FLOATING_TAB_BAR_HEIGHT + 34;
}

interface TabItemButtonProps {
  label: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  icon: (color: string) => React.ReactNode;
}

function TabItemButton({
  label,
  isFocused,
  onPress,
  onLongPress,
  icon,
}: TabItemButtonProps) {
  const tokens = useDesignTokens();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const iconColor = isFocused ? tokens.accentInk : tokens.inkMuted;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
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
      <Animated.View
        style={animatedStyle}
        className={`items-center justify-center px-3 py-1.5 rounded-full ${
          isFocused ? 'bg-accent-tint' : ''
        }`}
      >
        {isFocused && !tokens.isDark ? (
          <View className="w-5 h-1 rounded-full bg-accent mb-1" />
        ) : null}
        {icon(iconColor)}
        <Text
          numberOfLines={1}
          className={`text-[11px] font-medium-italic mt-0.5 ${
            isFocused ? 'text-accent-ink' : 'text-ink-muted'
          }`}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

/**
 * Custom detached floating bottom tab bar with center Kinetic Record orb,
 * italic active nav labels from design.md, and docked live playback mini-HUD.
 */
export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const playback = useRecorderStore((s) => s.playback);
  const recordingState = useRecorderStore((s) => s.recordingState);
  const draftCount = useRecorderStore((s) => s.draftActions.length);
  const orbScale = useSharedValue(1);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
  }));

  const routes = state.routes;
  const leftRoutes = routes.slice(0, 2);
  const rightRoutes = routes.slice(2);

  const renderIcon = (routeName: string, color: string) => {
    switch (routeName) {
      case 'index':
        return <Home size={20} color={color} strokeWidth={2.1} />;
      case 'flows':
        return <Layers size={20} color={color} strokeWidth={2.1} />;
      case 'analytics':
        return <Activity size={20} color={color} strokeWidth={2.1} />;
      case 'settings':
        return <Settings size={20} color={color} strokeWidth={2.1} />;
      default:
        return <Home size={20} color={color} strokeWidth={2.1} />;
    }
  };

  const renderTab = (route: (typeof routes)[number]) => {
    const routeIndex = routes.findIndex((r) => r.key === route.key);
    const isFocused = state.index === routeIndex;
    const { options } = descriptors[route.key];
    const label =
      typeof options.tabBarLabel === 'string'
        ? options.tabBarLabel
        : options.title ?? route.name;

    const handlePress = () => {
      if (Platform.OS !== 'web') {
        void Haptics.selectionAsync();
      }
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };

    const handleLongPress = () => {
      emitter.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    return (
      <TabItemButton
        key={route.key}
        label={label}
        isFocused={isFocused}
        onPress={handlePress}
        onLongPress={handleLongPress}
        icon={(color) => renderIcon(route.name, color)}
      />
    );
  };

  const handleOpenRecorder = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    router.push('/recorder');
  };

  const showLivePill =
    playback.status !== 'idle' || recordingState !== 'idle';

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        { bottom: Math.max(insets.bottom, 12) + 8 },
      ]}
    >
      {showLivePill ? (
        <View
          className="mb-2.5 px-3.5 py-2 rounded-full bg-elevated border border-border-strong flex-row items-center justify-between"
          style={tokens.isDark ? styles.darkShadow : styles.lightShadow}
        >
          {recordingState !== 'idle' ? (
            <>
              <Pressable
                onPress={handleOpenRecorder}
                className="flex-row items-center gap-2 flex-1"
              >
                <View className="w-2.5 h-2.5 rounded-full bg-danger" />
                <Text
                  numberOfLines={1}
                  className="text-[13px] font-semibold text-ink"
                >
                  Recording •{' '}
                  <Text className="font-bold-italic text-accent-ink">
                    {draftCount}
                  </Text>{' '}
                  steps
                </Text>
              </Pressable>
              <Pressable
                onPress={handleOpenRecorder}
                className="px-3 py-1 rounded-full bg-accent"
              >
                <Text className="text-[12px] font-semibold text-on-accent">
                  Review
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <View className="flex-row items-center gap-2 flex-1 mr-2">
                <View className="w-2.5 h-2.5 rounded-full bg-accent-stroke" />
                <Text
                  numberOfLines={1}
                  className="text-[13px] font-semibold text-ink flex-1"
                >
                  {playback.status === 'countdown'
                    ? `Starting in ${playback.countdownRemaining}s…`
                    : `${playback.flowName ?? 'Flow'} · ${
                        playback.currentStepIndex + 1
                      }/${playback.totalSteps}`}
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
        className="flex-row items-center px-2 rounded-full border border-floating-border bg-floating"
        style={[
          styles.dock,
          tokens.isDark ? styles.darkShadow : styles.lightShadow,
        ]}
      >
        {leftRoutes.map(renderTab)}

        <View className="px-1.5 items-center justify-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Record new gesture flow"
            onPressIn={() => {
              orbScale.set(withSpring(0.9, { damping: 14, stiffness: 340 }));
            }}
            onPressOut={() => {
              orbScale.set(withSpring(1, { damping: 14, stiffness: 340 }));
            }}
            onPress={handleOpenRecorder}
          >
            <Animated.View
              style={[
                orbStyle,
                styles.recordOrb,
                {
                  backgroundColor:
                    recordingState !== 'idle' ? tokens.danger : tokens.accent,
                  shadowColor:
                    recordingState !== 'idle' ? tokens.danger : tokens.accent,
                },
              ]}
              className="items-center justify-center rounded-full"
            >
              <CircleDot
                size={24}
                color={
                  recordingState !== 'idle' ? tokens.onDanger : tokens.onAccent
                }
                strokeWidth={2.4}
              />
            </Animated.View>
          </Pressable>
        </View>

        {rightRoutes.map(renderTab)}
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
  recordOrb: {
    width: 50,
    height: 50,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 8,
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
