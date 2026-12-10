import {
  CheckCircle2,
  ExternalLink,
  Layers,
  ShieldCheck,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { automationEngine } from '@/shared/services/automationEngine';
import type { NativePermissionStatus } from '@/shared/types/flow';

interface PermissionsCardProps {
  permissions: NativePermissionStatus;
}

export function PermissionsCard({ permissions }: PermissionsCardProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const native = permissions.isNativeAvailable;
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-3.5">
      <View>
        <Text className={`text-[16px] font-bold text-ink ${textAlign}`}>
          {t('settings.permissionsTitle')}
        </Text>
        <Text className={`text-[12px] font-sans text-ink-secondary mt-0.5 ${textAlign}`}>
          {native
            ? t('settings.permissionsNativeDesc')
            : t('settings.permissionsFallbackDesc')}
        </Text>
      </View>

      <View className={`rounded-[16px] bg-well p-3.5 ${rowDir} items-center gap-3`}>
        <ShieldCheck
          size={20}
          color={permissions.accessibilityEnabled ? tokens.success : tokens.ink}
        />
        <View className="flex-1">
          <Text className={`text-[14px] font-semibold text-ink ${textAlign}`}>
            {t('settings.accessibility')}
          </Text>
          <Text className={`text-[12px] font-sans text-ink-muted ${textAlign}`}>
            {t('settings.accessibilityDesc')}
          </Text>
        </View>
        {permissions.accessibilityEnabled ? (
          <CheckCircle2 size={18} color={tokens.success} />
        ) : (
          <Pressable
            disabled={!native}
            onPress={() => void automationEngine.openAccessibilitySettings()}
            className={`px-3 py-1.5 rounded-full ${rowDir} items-center gap-1 ${
              native ? 'bg-accent' : 'bg-card opacity-45'
            }`}
          >
            <Text
              className={`text-[12px] font-semibold ${
                native ? 'text-on-accent' : 'text-ink-muted'
              }`}
            >
              {t('settings.enable')}
            </Text>
            <ExternalLink
              size={12}
              color={native ? tokens.onAccent : tokens.inkMuted}
            />
          </Pressable>
        )}
      </View>

      <View className={`rounded-[16px] bg-well p-3.5 ${rowDir} items-center gap-3`}>
        <Layers
          size={20}
          color={permissions.overlayEnabled ? tokens.success : tokens.ink}
        />
        <View className="flex-1">
          <Text className={`text-[14px] font-semibold text-ink ${textAlign}`}>
            {t('settings.overlay')}
          </Text>
          <Text className={`text-[12px] font-sans text-ink-muted ${textAlign}`}>
            {t('settings.overlayDesc')}
          </Text>
        </View>
        {permissions.overlayEnabled ? (
          <CheckCircle2 size={18} color={tokens.success} />
        ) : (
          <Pressable
            disabled={!native}
            onPress={() => void automationEngine.openOverlaySettings()}
            className={`px-3 py-1.5 rounded-full ${rowDir} items-center gap-1 ${
              native ? 'bg-accent' : 'bg-card opacity-45'
            }`}
          >
            <Text
              className={`text-[12px] font-semibold ${
                native ? 'text-on-accent' : 'text-ink-muted'
              }`}
            >
              {t('settings.grant')}
            </Text>
            <ExternalLink
              size={12}
              color={native ? tokens.onAccent : tokens.inkMuted}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}
