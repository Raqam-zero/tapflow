import * as Haptics from 'expo-haptics';
import {
  Fingerprint,
  MoveRight,
  Play,
  Smartphone,
  Square,
} from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useDesignTokens } from '@/shared/constants/theme';
import type { AutomationFlow } from '@/shared/types/flow';
import { computeFlowDurationMs, formatDurationMs } from '@/shared/utils/formatters';

interface FlowGridCardProps {
  flow: AutomationFlow;
  isPlaying: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onPlayPress: () => void;
}

function getPrimaryIcon(flow: AutomationFlow, color: string) {
  const hasSwipe = flow.actions.some((a) => a.type === 'swipe');
  const hasAppLaunch = flow.actions.some((a) => a.type === 'app_launch');
  if (hasSwipe) return <MoveRight size={26} color={color} strokeWidth={2.2} />;
  if (hasAppLaunch) return <Smartphone size={26} color={color} strokeWidth={2} />;
  return <Fingerprint size={26} color={color} strokeWidth={2} />;
}

export function FlowGridCard({
  flow,
  isPlaying,
  onPress,
  onLongPress,
  onPlayPress,
}: FlowGridCardProps) {
  const tokens = useDesignTokens();
  const duration = formatDurationMs(computeFlowDurationMs(flow));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      className={`flex-1 bg-card border rounded-[24px] p-5 m-1.5 min-h-[158px] justify-between active:opacity-85 ${
        isPlaying ? 'border-accent-stroke' : 'border-border-subtle'
      }`}
    >
      <View className="flex-row items-start justify-between">
        <View className="pt-0.5">
          {getPrimaryIcon(flow, isPlaying ? tokens.accentInk : tokens.ink)}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Stop' : `Play ${flow.name}`}
          onPress={() => {
            if (Platform.OS !== 'web') {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            onPlayPress();
          }}
          hitSlop={8}
          className={`w-9 h-9 rounded-full items-center justify-center ${
            isPlaying ? 'bg-danger' : 'bg-well'
          }`}
        >
          {isPlaying ? (
            <Square size={12} color={tokens.onDanger} fill={tokens.onDanger} />
          ) : (
            <Play size={14} color={tokens.accentInk} fill={tokens.accentInk} />
          )}
        </Pressable>
      </View>

      <View className="mt-7">
        <Text
          numberOfLines={2}
          className="text-[16px] leading-[21px] font-bold text-ink"
        >
          {flow.name}
        </Text>
        <Text
          numberOfLines={1}
          className="text-[12px] font-sans text-ink-secondary mt-1"
        >
          {flow.actions.length} steps · {duration}
        </Text>
      </View>
    </Pressable>
  );
}
