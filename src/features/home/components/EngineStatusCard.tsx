import { ShieldAlert, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { NativePermissionStatus } from '@/shared/types/flow';

interface EngineStatusCardProps {
  permissions: NativePermissionStatus;
  onConfigure: () => void;
}

export function EngineStatusCard({
  permissions,
  onConfigure,
}: EngineStatusCardProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const ready =
    permissions.isNativeAvailable &&
    permissions.accessibilityEnabled &&
    permissions.overlayEnabled;

  return (
    <ScalePressable
      onPress={onConfigure}
      scaleTo={0.98}
      className={`bg-card border border-border-subtle rounded-[22px] p-4 ${
        isRTL ? 'flex-row-reverse' : 'flex-row'
      } items-center gap-3.5`}
    >
      <View className="w-11 h-11 rounded-full bg-well items-center justify-center">
        {ready ? (
          <ShieldCheck size={22} color={tokens.accentInk} />
        ) : (
          <ShieldAlert size={22} color={tokens.ink} />
        )}
      </View>

      <View className="flex-1">
        <Text
          className={`text-[15px] font-bold text-ink ${
            isRTL ? 'text-right' : 'text-left'
          }`}
        >
          {ready ? t('home.engineReady') : t('home.engineNeedsSetup')}
        </Text>
        <Text
          className={`text-[12px] font-sans text-ink-secondary mt-0.5 ${
            isRTL ? 'text-right' : 'text-left'
          }`}
        >
          {ready ? t('home.engineReadyDesc') : t('home.engineNeedsSetupDesc')}
        </Text>
      </View>
    </ScalePressable>
  );
}
