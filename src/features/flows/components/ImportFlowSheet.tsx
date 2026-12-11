import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Download } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { PillButton } from '@/shared/components/PillButton';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';

interface ImportFlowSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  onImport: (rawJson: string) => boolean;
}

export function ImportFlowSheet({ sheetRef, onImport }: ImportFlowSheetProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const [rawJson, setRawJson] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    const ok = onImport(rawJson);
    if (!ok) {
      setError(t('flows.importError'));
      return;
    }
    setRawJson('');
    setError(null);
    sheetRef.current?.dismiss();
  };

  return (
    <DetachedSheet sheetRef={sheetRef} scrollable>
      <View className="gap-4">
        <Text className={`text-[18px] font-bold text-ink ${textAlign}`}>
          {t('flows.importScript')}
        </Text>

        <TextInput
          value={rawJson}
          onChangeText={(txt) => {
            setRawJson(txt);
            if (error) setError(null);
          }}
          placeholder={t('flows.importPlaceholder')}
          placeholderTextColor={tokens.inkMuted}
          multiline
          textAlignVertical="top"
          className={`min-h-[140px] rounded-[16px] bg-well px-4 py-3 text-[13px] font-sans text-ink ${textAlign}`}
        />

        {error ? (
          <Text className={`text-[12px] font-medium text-danger ${textAlign}`}>
            {error}
          </Text>
        ) : null}

        <View className="gap-2">
          <PillButton
            label={t('flows.importSubmit')}
            variant="primary"
            disabled={rawJson.trim().length === 0}
            leftIcon={<Download size={16} color={tokens.onAccent} />}
            onPress={handleSubmit}
          />
          <PillButton
            label={t('flows.cancel')}
            variant="ghost"
            onPress={() => {
              setError(null);
              sheetRef.current?.dismiss();
            }}
          />
        </View>
      </View>
    </DetachedSheet>
  );
}
