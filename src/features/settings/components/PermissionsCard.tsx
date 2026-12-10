import {
  CheckCircle2,
  ExternalLink,
  Layers,
  ShieldCheck,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useDesignTokens } from '@/shared/constants/theme';
import { automationEngine } from '@/shared/services/automationEngine';
import type { NativePermissionStatus } from '@/shared/types/flow';

interface PermissionsCardProps {
  permissions: NativePermissionStatus;
}

export function PermissionsCard({ permissions }: PermissionsCardProps) {
  const tokens = useDesignTokens();
  const native = permissions.isNativeAvailable;

  return (
    <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-3.5">
      <View>
        <Text className="text-[16px] font-bold text-ink">
          Android Cross-App Permissions
        </Text>
        <Text className="text-[12px] font-sans text-ink-secondary mt-0.5">
          {native
            ? 'Required to record and replay gestures inside other apps.'
            : 'Requires Android dev build (npx expo run:android). Touch Pad mode is active now.'}
        </Text>
      </View>

      <View className="rounded-[16px] bg-well p-3.5 flex-row items-center gap-3">
        <ShieldCheck
          size={20}
          color={permissions.accessibilityEnabled ? tokens.success : tokens.ink}
        />
        <View className="flex-1">
          <Text className="text-[14px] font-semibold text-ink">
            Accessibility Service
          </Text>
          <Text className="text-[12px] font-sans text-ink-muted">
            Captures taps, swipes & app launches
          </Text>
        </View>
        {permissions.accessibilityEnabled ? (
          <CheckCircle2 size={18} color={tokens.success} />
        ) : (
          <Pressable
            disabled={!native}
            onPress={() => void automationEngine.openAccessibilitySettings()}
            className={`px-3 py-1.5 rounded-full flex-row items-center gap-1 ${
              native ? 'bg-accent' : 'bg-card opacity-45'
            }`}
          >
            <Text
              className={`text-[12px] font-semibold ${
                native ? 'text-on-accent' : 'text-ink-muted'
              }`}
            >
              Enable
            </Text>
            <ExternalLink
              size={12}
              color={native ? tokens.onAccent : tokens.inkMuted}
            />
          </Pressable>
        )}
      </View>

      <View className="rounded-[16px] bg-well p-3.5 flex-row items-center gap-3">
        <Layers
          size={20}
          color={permissions.overlayEnabled ? tokens.success : tokens.ink}
        />
        <View className="flex-1">
          <Text className="text-[14px] font-semibold text-ink">
            Floating Control HUD
          </Text>
          <Text className="text-[12px] font-sans text-ink-muted">
            Shows Confirm & Stop controls over apps
          </Text>
        </View>
        {permissions.overlayEnabled ? (
          <CheckCircle2 size={18} color={tokens.success} />
        ) : (
          <Pressable
            disabled={!native}
            onPress={() => void automationEngine.openOverlaySettings()}
            className={`px-3 py-1.5 rounded-full flex-row items-center gap-1 ${
              native ? 'bg-accent' : 'bg-card opacity-45'
            }`}
          >
            <Text
              className={`text-[12px] font-semibold ${
                native ? 'text-on-accent' : 'text-ink-muted'
              }`}
            >
              Grant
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
