import * as Haptics from 'expo-haptics';
import {
  Fingerprint,
  MoreHorizontal,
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

interface FlowListRowProps {
  flow: AutomationFlow;
  isPlaying: boolean;
  onPress: () => void;
  onPlayPress: () => void;
  onMorePress: () => void;
}

export function FlowListRow({
  flow,
  isPlaying,
  onPress,
  onPlayPress,
  onMorePress,
}: FlowListRowProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const appIconUri = useAppIcon(flow.targetPackageName);
  const duration = formatDurationMs(computeFlowDurationMs(flow));
  const hasSwipe = flow.actions.some((a) => a.type === 'swipe');
  const hasAppLaunch = flow.actions.some((a) => a.type === 'app_launch');
  const iconColor = isPlaying ? tokens.accentInk : tokens.ink;
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <ScalePressable
      onPress={onPress}
      scaleTo={0.98}
      className={`bg-card border rounded-[20px] px-4 py-3.5 mb-2.5 ${rowDir} items-center gap-3.5 ${
        isPlaying ? 'border-accent-stroke' : 'border-border-subtle'
      }`}
    >
      {appIconUri ? (
        <Image
          source={{ uri: appIconUri }}
          className="w-11 h-11 rounded-[14px]"
          resizeMode="cover"
        />
      ) : (
        <View className="w-11 h-11 rounded-[14px] bg-well items-center justify-center">
          {hasSwipe ? (
            <MoveRight size={20} color={iconColor} />
          ) : hasAppLaunch ? (
            <Smartphone size={20} color={iconColor} />
          ) : (
            <Fingerprint size={20} color={iconColor} />
          )}
        </View>
      )}

      <View className="flex-1">
        <Text numberOfLines={1} className={`text-[15px] font-bold text-ink ${textAlign}`}>
          {flow.name}
        </Text>
        <Text
          numberOfLines={1}
          className={`text-[12px] font-sans text-ink-secondary mt-0.5 ${textAlign}`}
        >
          {flow.targetAppName} · {t('flows.stepsCount', { count: flow.actions.length })} ·{' '}
          {duration}
        </Text>
      </View>

      <ScalePressable
        accessibilityLabel={isPlaying ? t('flows.stop') : t('flows.run')}
        onPress={() => {
          if (Platform.OS !== 'web') {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          }
          onPlayPress();
        }}
        hitSlop={6}
        scaleTo={0.92}
        className={`h-9 px-3.5 rounded-full ${rowDir} items-center gap-1.5 ${
          isPlaying ? 'bg-danger' : 'bg-accent'
        }`}
      >
        {isPlaying ? (
          <Square size={11} color={tokens.onDanger} fill={tokens.onDanger} />
        ) : (
          <Play size={12} color={tokens.onAccent} fill={tokens.onAccent} />
        )}
        <Text
          className={`text-[12px] font-semibold ${
            isPlaying ? 'text-on-danger' : 'text-on-accent'
          }`}
        >
          {isPlaying ? t('flows.stop') : t('flows.run')}
        </Text>
      </ScalePressable>

      <ScalePressable
        accessibilityLabel="More options"
        onPress={onMorePress}
        hitSlop={8}
        scaleTo={0.9}
        className="w-8 h-8 rounded-full items-center justify-center"
      >
        <MoreHorizontal size={18} color={tokens.inkMuted} />
      </ScalePressable>
    </ScalePressable>
  );
}
