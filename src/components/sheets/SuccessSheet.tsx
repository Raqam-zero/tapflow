import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { CheckCircle2 } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { DetachedBottomSheet } from '@/components/sheets/DetachedBottomSheet';
import { PillButton } from '@/components/ui/PillButton';
import { useDesignTokens } from '@/constants/theme';

interface SuccessSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  title: string;
  description: string;
  primaryLabel?: string;
  onPrimaryPress?: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
}

export function SuccessSheet({
  sheetRef,
  title,
  description,
  primaryLabel = 'Done',
  onPrimaryPress,
  secondaryLabel,
  onSecondaryPress,
}: SuccessSheetProps) {
  const tokens = useDesignTokens();

  return (
    <DetachedBottomSheet sheetRef={sheetRef}>
      <View className="items-center pt-2">
        <View className="w-14 h-14 rounded-full bg-success-tint items-center justify-center mb-4">
          <CheckCircle2 size={30} color={tokens.success} strokeWidth={2.3} />
        </View>

        <Text className="text-[18px] leading-6 font-semibold text-ink text-center">
          {title}
        </Text>
        <Text className="text-[14px] leading-5 font-sans text-ink-secondary text-center mt-2 mb-6 px-2">
          {description}
        </Text>

        <View className="w-full gap-2">
          <PillButton
            label={primaryLabel}
            variant="primary"
            onPress={() => {
              sheetRef.current?.dismiss();
              onPrimaryPress?.();
            }}
          />
          {secondaryLabel ? (
            <PillButton
              label={secondaryLabel}
              variant="ghost"
              onPress={() => {
                sheetRef.current?.dismiss();
                onSecondaryPress?.();
              }}
            />
          ) : null}
        </View>
      </View>
    </DetachedBottomSheet>
  );
}
