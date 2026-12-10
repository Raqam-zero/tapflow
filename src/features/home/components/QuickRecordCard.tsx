import { CircleDot } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { PillButton } from '@/shared/components/PillButton';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';

interface QuickRecordCardProps {
  onStartRecord: () => void;
}

export function QuickRecordCard({ onStartRecord }: QuickRecordCardProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-4">
      <View className="gap-1">
        <Text className={`text-[22px] leading-[30px] font-bold text-ink ${textAlign}`}>
          {t('home.heroTitle')}
        </Text>
        <Text className={`text-[13px] leading-[21px] font-sans text-ink-secondary ${textAlign}`}>
          {t('home.heroSubtitle')}
        </Text>
      </View>

      <PillButton
        label={t('home.startRecord')}
        variant="primary"
        leftIcon={
          <CircleDot size={18} color={tokens.onAccent} strokeWidth={2.4} />
        }
        onPress={onStartRecord}
      />
    </View>
  );
}
