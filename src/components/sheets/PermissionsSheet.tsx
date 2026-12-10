import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import {
  CheckCircle2,
  ExternalLink,
  Layers,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { DetachedBottomSheet } from '@/components/sheets/DetachedBottomSheet';
import { PillButton } from '@/components/ui/PillButton';
import { useDesignTokens } from '@/constants/theme';
import { automationEngine } from '@/services/automationEngine';
import { useRecorderStore } from '@/store/useRecorderStore';

interface PermissionsSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
}

export function PermissionsSheet({ sheetRef }: PermissionsSheetProps) {
  const tokens = useDesignTokens();
  const permissions = useRecorderStore((s) => s.permissions);

  const isAndroid = Platform.OS === 'android';

  return (
    <DetachedBottomSheet sheetRef={sheetRef} scrollable>
      <View className="gap-4">
        <View className="items-center">
          <View className="w-12 h-12 rounded-full bg-accent-tint items-center justify-center mb-3">
            <ShieldCheck size={24} color={tokens.accentInk} />
          </View>
          <Text className="text-[18px] font-semibold text-ink text-center">
            Gesture Automation Engine
          </Text>
          <Text className="text-[13px] font-sans text-ink-secondary text-center mt-1">
            {permissions.isNativeAvailable
              ? 'Native Android Accessibility bridge detected.'
              : isAndroid
                ? 'Run an Android development build (npx expo run:android) to unlock cross-app touch recording & replay.'
                : 'Cross-app touch injection requires Android Accessibility. Interactive Sandbox mode is ready right now.'}
          </Text>
        </View>

        <View className="gap-2.5">
          {/* Native Module Row */}
          <View className="rounded-[16px] bg-card border border-border-subtle p-3.5 flex-row items-center gap-3">
            <View className="w-9 h-9 rounded-full bg-well items-center justify-center">
              <Smartphone size={17} color={tokens.info} />
            </View>
            <View className="flex-1">
              <Text className="text-[14px] font-semibold text-ink">
                Native Android Module
              </Text>
              <Text className="text-[12px] font-sans text-ink-muted">
                {permissions.isNativeAvailable
                  ? `Active (API ${permissions.apiLevel})`
                  : 'Expo Go / Web — Sandbox Active'}
              </Text>
            </View>
            {permissions.isNativeAvailable ? (
              <CheckCircle2 size={18} color={tokens.success} />
            ) : (
              <Sparkles size={16} color={tokens.accentInk} />
            )}
          </View>

          {/* Accessibility Service Row */}
          <View className="rounded-[16px] bg-card border border-border-subtle p-3.5 flex-row items-center gap-3">
            <View className="w-9 h-9 rounded-full bg-well items-center justify-center">
              <ShieldCheck
                size={17}
                color={
                  permissions.accessibilityEnabled
                    ? tokens.success
                    : tokens.warning
                }
              />
            </View>
            <View className="flex-1">
              <Text className="text-[14px] font-semibold text-ink">
                Accessibility Service
              </Text>
              <Text className="text-[12px] font-sans text-ink-muted">
                Captures taps, swipes & replays across apps
              </Text>
            </View>
            {permissions.accessibilityEnabled ? (
              <CheckCircle2 size={18} color={tokens.success} />
            ) : (
              <Pressable
                disabled={!permissions.isNativeAvailable}
                onPress={() => void automationEngine.openAccessibilitySettings()}
                className={`px-3 py-1.5 rounded-full flex-row items-center gap-1 ${
                  permissions.isNativeAvailable
                    ? 'bg-accent'
                    : 'bg-well opacity-50'
                }`}
              >
                <Text
                  className={`text-[12px] font-semibold ${
                    permissions.isNativeAvailable
                      ? 'text-on-accent'
                      : 'text-ink-muted'
                  }`}
                >
                  Enable
                </Text>
                <ExternalLink
                  size={12}
                  color={
                    permissions.isNativeAvailable
                      ? tokens.onAccent
                      : tokens.inkMuted
                  }
                />
              </Pressable>
            )}
          </View>

          {/* Floating Overlay Row */}
          <View className="rounded-[16px] bg-card border border-border-subtle p-3.5 flex-row items-center gap-3">
            <View className="w-9 h-9 rounded-full bg-well items-center justify-center">
              <Layers
                size={17}
                color={
                  permissions.overlayEnabled ? tokens.success : tokens.warning
                }
              />
            </View>
            <View className="flex-1">
              <Text className="text-[14px] font-semibold text-ink">
                Floating Control Overlay
              </Text>
              <Text className="text-[12px] font-sans text-ink-muted">
                Shows Confirm / Stop HUD over other apps
              </Text>
            </View>
            {permissions.overlayEnabled ? (
              <CheckCircle2 size={18} color={tokens.success} />
            ) : (
              <Pressable
                disabled={!permissions.isNativeAvailable}
                onPress={() => void automationEngine.openOverlaySettings()}
                className={`px-3 py-1.5 rounded-full flex-row items-center gap-1 ${
                  permissions.isNativeAvailable
                    ? 'bg-accent'
                    : 'bg-well opacity-50'
                }`}
              >
                <Text
                  className={`text-[12px] font-semibold ${
                    permissions.isNativeAvailable
                      ? 'text-on-accent'
                      : 'text-ink-muted'
                  }`}
                >
                  Grant
                </Text>
                <ExternalLink
                  size={12}
                  color={
                    permissions.isNativeAvailable
                      ? tokens.onAccent
                      : tokens.inkMuted
                  }
                />
              </Pressable>
            )}
          </View>
        </View>

        <View className="gap-2 pt-1">
          <PillButton
            label="Refresh Status"
            variant="primary"
            onPress={() => {
              void automationEngine.refreshPermissions();
              sheetRef.current?.dismiss();
            }}
          />
          <PillButton
            label="Close"
            variant="ghost"
            onPress={() => sheetRef.current?.dismiss()}
          />
        </View>
      </View>
    </DetachedBottomSheet>
  );
}
