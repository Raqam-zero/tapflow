import { ChevronRight } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDesignTokens } from '@/constants/theme';

interface BentoKpiCardProps {
  value: string;
  label: string;
  icon: React.ReactNode;
  accentDotColor?: string;
  onPress?: () => void;
}

/**
 * 20px-radius bento KPI card with signature Bold Italic numerals (design.md 6.3).
 */
export function BentoKpiCard({
  value,
  label,
  icon,
  accentDotColor,
  onPress,
}: BentoKpiCardProps) {
  const tokens = useDesignTokens();

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="flex-1 bg-card border border-border-subtle rounded-[20px] p-4 active:opacity-85"
      style={!tokens.isDark ? styles.lightShadow : undefined}
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-row items-center gap-2">
          {accentDotColor ? (
            <View
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: accentDotColor }}
            />
          ) : null}
          <Text
            numberOfLines={1}
            className="text-[28px] leading-[32px] font-bold-italic text-ink tracking-tight"
            style={styles.tabular}
          >
            {value}
          </Text>
        </View>
        <View className="w-8 h-8 rounded-full bg-accent-tint items-center justify-center">
          {icon}
        </View>
      </View>

      <View className="flex-row items-center justify-between mt-7">
        <Text
          numberOfLines={1}
          className="text-[13px] font-medium text-ink-secondary flex-1 mr-1"
        >
          {label}
        </Text>
        <ChevronRight size={14} color={tokens.inkMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  lightShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
});
