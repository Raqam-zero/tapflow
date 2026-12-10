import * as Haptics from 'expo-haptics';
import {
  Fingerprint,
  MoveRight,
  Play,
  Smartphone,
  Square,
} from 'lucide-react-native';
import React from 'react';
import { Image, Platform, Text, View } from 'react-native';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { useAppIcon } from '@/shared/services/appIconCache';
import type { AutomationFlow } from '@/shared/types/flow';
import { computeFlowDurationMs, formatDurationMs } from '@/shared/utils/formatters';

interface FlowGridCardProps {
  flow: AutomationFlow;
  isPlaying: boolean;
  onPress: () => void;
  onLongPress?: () => void;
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
  const { t, isRTL } = useAppI18n();
  const appIconUri = useAppIcon(flow.targetPackageName);
  const duration = formatDurationMs(computeFlowDurationMs(flow));
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <ScalePressable
      onPress={onPress}
      onLongPress={onLongPress}
      scaleTo={0.97}
      containerClassName="flex-1"
      className={`flex-1 bg-card border rounded-[24px] p-5 m-1.5 min-h-[158px] justify-between ${
        isPlaying ? 'border-accent-stroke' : 'border-border-subtle'
      }`}
    >
      <View className={`${rowDir} items-start justify-between`}>
        <View className="pt-0.5">
          {appIconUri ? (
            <Image
              source={{ uri: appIconUri }}
              className="w-9 h-9 rounded-[10px]"
              resizeMode="cover"
            />
          ) : (
            getPrimaryIcon(flow, isPlaying ? tokens.accentInk : tokens.ink)
          )}
        </View>

        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? t('flows.stop') : flow.name}
          onPress={() => {
            if (Platform.OS !== 'web') {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            onPlayPress();
          }}
          hitSlop={8}
          scaleTo={0.9}
          className={`w-9 h-9 rounded-full items-center justify-center ${
            isPlaying ? 'bg-danger' : 'bg-well'
          }`}
        >
          {isPlaying ? (
            <Square size={12} color={tokens.onDanger} fill={tokens.onDanger} />
          ) : (
            <Play size={14} color={tokens.accentInk} fill={tokens.accentInk} />
          )}
        </ScalePressable>
      </View>

      <View className="mt-7">
        <Text
          numberOfLines={2}
          className={`text-[16px] leading-[22px] font-bold text-ink ${textAlign}`}
        >
          {flow.name}
        </Text>
        <Text
          numberOfLines={1}
          className={`text-[12px] font-sans text-ink-secondary mt-1 ${textAlign}`}
        >
          {t('flows.stepsCount', { count: flow.actions.length })} · {duration}
        </Text>
      </View>
    </ScalePressable>
  );
}
