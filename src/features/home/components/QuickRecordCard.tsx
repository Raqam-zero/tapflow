import { CircleDot, Smartphone, Sparkles } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { PillButton } from '@/shared/components/PillButton';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { RecordingMode } from '@/shared/types/flow';

interface QuickRecordCardProps {
  recordingMode: RecordingMode;
  onChangeMode: (mode: RecordingMode) => void;
  onRecordInApp: () => void;
  onRecordAnywhere: () => void;
}

export function QuickRecordCard({
  recordingMode,
  onChangeMode,
  onRecordInApp,
  onRecordAnywhere,
}: QuickRecordCardProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';

  return (
    <View className="bg-card border border-border-subtle rounded-[24px] p-4 gap-3">
      <View className={`${rowDir} items-center justify-between gap-2`}>
        <View className={`${rowDir} items-center gap-2`}>
          <Sparkles size={16} color={tokens.accentInk} />
          <Text className="text-[15px] font-bold text-ink">
            {t('home.quickRecordTitle')}
          </Text>
        </View>

        <View className={`${rowDir} bg-well rounded-full p-1 gap-1`}>
          {(['smart', 'normal'] as const).map((mode) => {
            const active = recordingMode === mode;
            return (
              <ScalePressable
                key={mode}
                scaleTo={0.94}
                onPress={() => onChangeMode(mode)}
                className={`px-3 py-1 rounded-full ${
                  active ? 'bg-accent' : 'bg-transparent'
                }`}
              >
                <Text
                  className={`text-[11px] ${
                    active
                      ? 'font-bold text-on-accent'
                      : 'font-medium text-ink-secondary'
                  }`}
                >
                  {mode === 'smart' ? t('home.smartMode') : t('home.normalMode')}
                </Text>
              </ScalePressable>
            );
          })}
        </View>
      </View>

      <View className="gap-2">
        <PillButton
          label={t('home.recordInApp')}
          variant="primary"
          leftIcon={
            <Smartphone size={17} color={tokens.onAccent} strokeWidth={2.3} />
          }
          onPress={onRecordInApp}
        />

        <PillButton
          label={t('home.quickRecordHud')}
          variant="secondary"
          leftIcon={<CircleDot size={17} color={tokens.accentInk} strokeWidth={2.3} />}
          onPress={onRecordAnywhere}
        />
      </View>
    </View>
  );
}
