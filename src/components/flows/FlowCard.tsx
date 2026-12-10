import * as Haptics from 'expo-haptics';
import {
  Clock,
  Layers,
  MoreHorizontal,
  Play,
  Repeat,
  Smartphone,
  Square,
  Star,
} from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CATEGORY_META, useDesignTokens } from '@/constants/theme';
import type { AutomationFlow } from '@/types/flow';
import { computeFlowDurationMs, formatDurationMs, formatRelativeTime } from '@/utils/formatters';

interface FlowCardProps {
  flow: AutomationFlow;
  layout?: 'list' | 'grid';
  isPlaying?: boolean;
  onPress: () => void;
  onPlayPress: () => void;
  onMorePress?: () => void;
}

/**
 * Split horizontal media-style card (design.md 6.4) in list mode,
 * or compact bento card in grid mode. Optimized for @shopify/flash-list recycling.
 */
export function FlowCard({
  flow,
  layout = 'list',
  isPlaying = false,
  onPress,
  onPlayPress,
  onMorePress,
}: FlowCardProps) {
  const tokens = useDesignTokens();
  const cat = CATEGORY_META[flow.category];
  const badgeColor = tokens[cat.badgeKey];
  const durationLabel = formatDurationMs(computeFlowDurationMs(flow));
  const initials = flow.targetAppName.slice(0, 2).toUpperCase();

  const handlePlay = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPlayPress();
  };

  if (layout === 'grid') {
    return (
      <Pressable
        onPress={onPress}
        className="flex-1 bg-card border border-border-subtle rounded-[18px] p-3.5 m-1.5 active:opacity-85"
        style={!tokens.isDark ? styles.lightShadow : undefined}
      >
        <View className="flex-row items-center justify-between mb-3">
          <View className="w-10 h-10 rounded-full bg-well items-center justify-center border border-border-subtle">
            <Text
              className="text-[13px] font-bold-italic"
              style={{ color: badgeColor }}
            >
              {initials}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? 'Stop flow' : `Play ${flow.name}`}
            onPress={handlePlay}
            hitSlop={6}
            className={`w-9 h-9 rounded-full items-center justify-center ${
              isPlaying ? 'bg-danger' : 'bg-accent'
            }`}
          >
            {isPlaying ? (
              <Square size={13} color={tokens.onDanger} fill={tokens.onDanger} />
            ) : (
              <Play size={14} color={tokens.onAccent} fill={tokens.onAccent} />
            )}
          </Pressable>
        </View>

        <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
          {cat.label}
        </Text>
        <Text
          numberOfLines={2}
          className="text-[15px] font-semibold text-ink mt-0.5 min-h-[40px]"
        >
          {flow.name}
        </Text>

        <View className="flex-row items-center gap-2.5 mt-3 pt-2.5 border-t border-border-subtle">
          <View className="flex-row items-center gap-1">
            <Layers size={12} color={tokens.info} />
            <Text className="text-[12px] font-medium text-ink-secondary">
              {flow.actions.length}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Clock size={12} color={tokens.accentInk} />
            <Text className="text-[12px] font-medium text-ink-secondary">
              {durationLabel}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Repeat size={12} color={tokens.warning} />
            <Text className="text-[12px] font-medium text-ink-secondary">
              {flow.playback.repeatCount === 0
                ? '∞'
                : `${flow.playback.repeatCount}x`}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      className="bg-card border border-border-subtle rounded-[18px] overflow-hidden flex-row mb-3 active:opacity-90"
      style={!tokens.isDark ? styles.lightShadow : undefined}
    >
      {/* Left visual panel (~28% width inspired by design.md 6.4 split cards) */}
      <View className="w-[96px] bg-well items-center justify-center p-3 border-r border-border-subtle">
        <View
          className="w-14 h-14 rounded-full items-center justify-center border-2"
          style={{
            backgroundColor: tokens.card,
            borderColor: isPlaying ? tokens.accentStroke : badgeColor,
          }}
        >
          <Text
            className="text-[18px] font-bold-italic"
            style={{ color: badgeColor }}
          >
            {initials}
          </Text>
        </View>
        <View className="flex-row items-center gap-1 mt-2">
          <Smartphone size={10} color={tokens.inkMuted} />
          <Text
            numberOfLines={1}
            className="text-[10px] font-medium text-ink-muted max-w-[74px]"
          >
            {flow.targetAppName}
          </Text>
        </View>
      </View>

      {/* Right content panel */}
      <View className="flex-1 px-3.5 py-3 justify-between">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
                {cat.label}
              </Text>
              {flow.isFavorite ? (
                <Star size={11} color={tokens.warning} fill={tokens.warning} />
              ) : null}
              <Text className="text-[11px] font-sans text-ink-muted">
                · {formatRelativeTime(flow.lastRunAt)}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              className="text-[15px] font-semibold text-ink mt-0.5"
            >
              {flow.name}
            </Text>
          </View>

          {onMorePress ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Options for ${flow.name}`}
              onPress={onMorePress}
              hitSlop={10}
              className="w-8 h-8 rounded-full items-center justify-center active:bg-well"
            >
              <MoreHorizontal size={17} color={tokens.inkMuted} />
            </Pressable>
          ) : null}
        </View>

        <View className="flex-row items-center justify-between mt-3">
          <View className="flex-row items-center gap-3">
            <View className="flex-row items-center gap-1">
              <Layers size={13} color={tokens.info} />
              <Text className="text-[12px] font-medium text-ink-secondary">
                {flow.actions.length} steps
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Clock size={13} color={tokens.accentInk} />
              <Text className="text-[12px] font-medium text-ink-secondary">
                {durationLabel}
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Repeat size={13} color={tokens.warning} />
              <Text className="text-[12px] font-medium text-ink-secondary">
                {flow.playback.repeatCount === 0
                  ? '∞'
                  : `${flow.playback.repeatCount}×`}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? 'Stop flow' : `Play ${flow.name}`}
            onPress={handlePlay}
            hitSlop={8}
            className={`h-9 px-3.5 rounded-full flex-row items-center gap-1.5 ${
              isPlaying ? 'bg-danger' : 'bg-accent'
            }`}
          >
            {isPlaying ? (
              <>
                <Square size={11} color={tokens.onDanger} fill={tokens.onDanger} />
                <Text className="text-[12px] font-semibold text-on-danger">
                  Stop
                </Text>
              </>
            ) : (
              <>
                <Play size={12} color={tokens.onAccent} fill={tokens.onAccent} />
                <Text className="text-[12px] font-semibold text-on-accent">
                  Run
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lightShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
});
