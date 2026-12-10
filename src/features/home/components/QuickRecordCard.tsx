import { CircleDot } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { PillButton } from '@/shared/components/PillButton';
import { useDesignTokens } from '@/shared/constants/theme';

interface QuickRecordCardProps {
  onStartRecord: () => void;
}

export function QuickRecordCard({ onStartRecord }: QuickRecordCardProps) {
  const tokens = useDesignTokens();

  return (
    <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-4">
      <View className="gap-1">
        <Text className="text-[22px] leading-[28px] font-bold text-ink">
          Record & Replay
        </Text>
        <Text className="text-[13px] leading-[19px] font-sans text-ink-secondary">
          Start recording, perform your taps, swipes, or open any app, confirm —
          then replay the exact actions anytime.
        </Text>
      </View>

      <PillButton
        label="Record New Sequence"
        variant="primary"
        leftIcon={
          <CircleDot size={18} color={tokens.onAccent} strokeWidth={2.4} />
        }
        onPress={onStartRecord}
      />
    </View>
  );
}
