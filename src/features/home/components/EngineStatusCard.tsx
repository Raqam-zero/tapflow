import { ShieldAlert, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useDesignTokens } from '@/shared/constants/theme';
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
  const ready =
    permissions.isNativeAvailable &&
    permissions.accessibilityEnabled &&
    permissions.overlayEnabled;

  return (
    <Pressable
      onPress={onConfigure}
      className="bg-card border border-border-subtle rounded-[22px] p-4 flex-row items-center gap-3.5 active:opacity-85"
    >
      <View className="w-11 h-11 rounded-full bg-well items-center justify-center">
        {ready ? (
          <ShieldCheck size={22} color={tokens.accentInk} />
        ) : (
          <ShieldAlert size={22} color={tokens.ink} />
        )}
      </View>

      <View className="flex-1">
        <Text className="text-[15px] font-bold text-ink">
          {ready ? 'Cross-App Engine Ready' : 'Enable Device Permissions'}
        </Text>
        <Text className="text-[12px] font-sans text-ink-secondary mt-0.5">
          {ready
            ? 'Accessibility & Floating HUD active for all apps'
            : 'Turn on Accessibility & Overlay in Settings to control other apps'}
        </Text>
      </View>
    </Pressable>
  );
}
