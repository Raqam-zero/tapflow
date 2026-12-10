import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { AlertTriangle } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { PillButton } from '@/shared/components/PillButton';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';

interface ConfirmDeleteSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

export function ConfirmDeleteSheet({
  sheetRef,
  title,
  description,
  confirmLabel,
  onConfirm,
}: ConfirmDeleteSheetProps) {
  const tokens = useDesignTokens();
  const { t } = useAppI18n();

  return (
    <DetachedSheet sheetRef={sheetRef}>
      <View className="items-center pt-2">
        <View className="w-14 h-14 rounded-full bg-danger-tint items-center justify-center mb-4">
          <AlertTriangle size={26} color={tokens.danger} strokeWidth={2.2} />
        </View>
        <Text className="text-[18px] font-bold text-ink text-center">
          {title}
        </Text>
        <Text className="text-[14px] font-sans text-ink-secondary text-center mt-2 mb-6 px-2">
          {description}
        </Text>
        <View className="w-full gap-2">
          <PillButton
            label={confirmLabel ?? t('flows.deleteConfirm')}
            variant="danger"
            onPress={() => {
              sheetRef.current?.dismiss();
              onConfirm();
            }}
          />
          <PillButton
            label={t('flows.cancel')}
            variant="ghost"
            onPress={() => sheetRef.current?.dismiss()}
          />
        </View>
      </View>
    </DetachedSheet>
  );
}
