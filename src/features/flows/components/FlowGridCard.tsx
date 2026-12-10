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
import { Platform, Text, View } from 'react-native';
import Sortable from 'react-native-sortables';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { AutomationFlow } from '@/shared/types/flow';
import { computeFlowDurationMs, formatDurationMs } from '@/shared/utils/formatters';

interface FlowGridCardProps {
  flow: AutomationFlow;
  isPlaying: boolean;
  sortable?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  onMorePress?: () => void;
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
  sortable = false,
  onPress,
  onLongPress,
  onMorePress,
  onPlayPress,
}: FlowGridCardProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const duration = formatDurationMs(computeFlowDurationMs(flow));
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const triggerPlay = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPlayPress();
  };

  const cardBody = (
    <>
      <View className={`${rowDir} items-start justify-between`}>
        <View className="pt-0.5">
          {getPrimaryIcon(flow, isPlaying ? tokens.accentInk : tokens.ink)}
        </View>

        <View className={`${rowDir} items-center gap-1`}>
          {onMorePress ? (
            sortable ? (
              <Sortable.Touchable onTap={onMorePress}>
                <View className="w-8 h-8 rounded-full items-center justify-center">
                  <MoreHorizontal size={17} color={tokens.inkMuted} />
                </View>
              </Sortable.Touchable>
            ) : (
              <ScalePressable
                accessibilityRole="button"
                accessibilityLabel="More options"
                onPress={onMorePress}
                hitSlop={6}
                scaleTo={0.9}
                className="w-8 h-8 rounded-full items-center justify-center"
              >
                <MoreHorizontal size={17} color={tokens.inkMuted} />
              </ScalePressable>
            )
          ) : null}

          {sortable ? (
            <Sortable.Touchable onTap={triggerPlay}>
              <View
                className={`w-9 h-9 rounded-full items-center justify-center ${
                  isPlaying ? 'bg-danger' : 'bg-well'
                }`}
              >
                {isPlaying ? (
                  <Square size={12} color={tokens.onDanger} fill={tokens.onDanger} />
                ) : (
                  <Play size={14} color={tokens.accentInk} fill={tokens.accentInk} />
                )}
              </View>
            </Sortable.Touchable>
          ) : (
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? t('flows.stop') : flow.name}
              onPress={triggerPlay}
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
          )}
        </View>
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
    </>
  );

  if (sortable) {
    return (
      <Sortable.Touchable onTap={onPress}>
        <View
          className={`bg-card border rounded-[24px] p-5 min-h-[158px] justify-between ${
            isPlaying ? 'border-accent-stroke' : 'border-border-subtle'
          }`}
        >
          {cardBody}
        </View>
      </Sortable.Touchable>
    );
  }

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
      {cardBody}
    </ScalePressable>
  );
}
