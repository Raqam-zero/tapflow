import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  Download,
  ExternalLink,
  Moon,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { EdgeFadeShadows } from '@/components/layout/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/components/layout/FloatingHeader';
import { useFloatingFooterOffset } from '@/components/navigation/FloatingTabBar';
import { ConfirmDeleteSheet } from '@/components/sheets/ConfirmDeleteSheet';
import { DetachedBottomSheet } from '@/components/sheets/DetachedBottomSheet';
import { PermissionsSheet } from '@/components/sheets/PermissionsSheet';
import { SuccessSheet } from '@/components/sheets/SuccessSheet';
import { Chip } from '@/components/ui/Chip';
import { FormField } from '@/components/ui/FormField';
import { PillButton } from '@/components/ui/PillButton';
import { useDesignTokens } from '@/constants/theme';
import {
  defaultSettingsFormSchema,
  type DefaultSettingsFormValues,
} from '@/schemas/flowSchemas';
import { automationEngine } from '@/services/automationEngine';
import { useFlowStore } from '@/store/useFlowStore';
import { useRecorderStore } from '@/store/useRecorderStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { ThemePreference } from '@/types/flow';

const SPEED_PRESETS = [0.5, 1, 1.5, 2];
const COUNTDOWN_PRESETS = [0, 1, 2, 3, 5];

export default function SettingsScreen() {
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();

  const themePreference = useSettingsStore((s) => s.themePreference);
  const setThemePreference = useSettingsStore((s) => s.setThemePreference);
  const defaultSpeedMultiplier = useSettingsStore(
    (s) => s.defaultSpeedMultiplier
  );
  const defaultCountdownSeconds = useSettingsStore(
    (s) => s.defaultCountdownSeconds
  );
  const defaultLoopDelayMs = useSettingsStore((s) => s.defaultLoopDelayMs);
  const showTouchMarkers = useSettingsStore((s) => s.showTouchMarkers);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const minimizeOnRecord = useSettingsStore((s) => s.minimizeOnRecord);
  const updatePlaybackDefaults = useSettingsStore(
    (s) => s.updatePlaybackDefaults
  );

  const permissions = useRecorderStore((s) => s.permissions);
  const flows = useFlowStore((s) => s.flows);
  const importFlowFromJson = useFlowStore((s) => s.importFlowFromJson);
  const resetDemoData = useFlowStore((s) => s.resetDemoData);

  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState({
    title: 'Settings Saved',
    description: 'Your default playback and recorder preferences have been updated.',
  });

  const permissionsSheetRef = useRef<BottomSheetModal>(null);
  const successSheetRef = useRef<BottomSheetModal>(null);
  const resetSheetRef = useRef<BottomSheetModal>(null);
  const importSheetRef = useRef<BottomSheetModal>(null);
  const exportSheetRef = useRef<BottomSheetModal>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<DefaultSettingsFormValues>({
    resolver: zodResolver(defaultSettingsFormSchema),
    defaultValues: {
      defaultSpeedMultiplier,
      defaultCountdownSeconds,
      defaultLoopDelayMs,
      showTouchMarkers,
      hapticsEnabled,
      minimizeOnRecord,
    },
  });

  const onSubmitSettings = (values: DefaultSettingsFormValues) => {
    updatePlaybackDefaults(values);
    setSuccessInfo({
      title: 'Preferences Saved',
      description: `Default speed ${values.defaultSpeedMultiplier}× and ${values.defaultCountdownSeconds}s countdown applied.`,
    });
    successSheetRef.current?.present();
  };

  const handleImportSubmit = () => {
    const res = importFlowFromJson(importJson);
    if (!res.ok) {
      setImportError(res.error);
      return;
    }
    setImportError(null);
    setImportJson('');
    importSheetRef.current?.dismiss();
    setSuccessInfo({
      title: 'Flow Imported',
      description: `"${res.flow.name}" (${res.flow.actions.length} steps) was added to your library.`,
    });
    setTimeout(() => successSheetRef.current?.present(), 200);
  };

  const sampleExportJson = JSON.stringify(
    flows[0]
      ? {
          name: flows[0].name,
          category: flows[0].category,
          targetAppName: flows[0].targetAppName,
          targetPackageName: flows[0].targetPackageName,
          notes: flows[0].notes,
          actions: flows[0].actions,
          playback: flows[0].playback,
        }
      : {},
    null,
    2
  );

  const themeOptions: {
    key: ThemePreference;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'dark',
      label: 'Dark',
      icon: (
        <Moon
          size={15}
          color={themePreference === 'dark' ? tokens.onAccent : tokens.inkSecondary}
        />
      ),
    },
    {
      key: 'light',
      label: 'Light',
      icon: (
        <Sun
          size={15}
          color={
            themePreference === 'light' ? tokens.onAccent : tokens.inkSecondary
          }
        />
      ),
    },
    {
      key: 'system',
      label: 'System',
      icon: (
        <Smartphone
          size={15}
          color={
            themePreference === 'system' ? tokens.onAccent : tokens.inkSecondary
          }
        />
      ),
    },
  ];

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: bottomOffset,
          paddingHorizontal: 16,
          gap: 16,
        }}
      >
        {/* Appearance Card (Uniwind live theme switching) */}
        <View className="bg-card border border-border-subtle rounded-[20px] p-4">
          <Text className="text-[15px] font-semibold text-ink mb-1">
            Appearance
          </Text>
          <Text className="text-[12px] font-sans text-ink-secondary mb-3.5">
            Dark-first kinetic surface with WCAG-accessible Light mode
          </Text>

          <View className="flex-row gap-2">
            {themeOptions.map((opt) => {
              const selected = themePreference === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setThemePreference(opt.key)}
                  className={`flex-1 h-11 rounded-full flex-row items-center justify-center gap-1.5 ${
                    selected
                      ? 'bg-accent'
                      : 'bg-well border border-border-subtle'
                  }`}
                >
                  {opt.icon}
                  <Text
                    className={`text-[13px] ${
                      selected
                        ? 'font-semibold text-on-accent'
                        : 'font-medium text-ink-secondary'
                    }`}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Native Android Engine Card */}
        <View className="bg-card border border-border-subtle rounded-[20px] p-4 gap-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-full bg-accent-tint items-center justify-center">
                <ShieldCheck size={18} color={tokens.accentInk} />
              </View>
              <View>
                <Text className="text-[15px] font-semibold text-ink">
                  Cross-App Engine
                </Text>
                <Text className="text-[12px] font-sans text-ink-muted">
                  {permissions.isNativeAvailable
                    ? 'Android Native Module Linked'
                    : 'Interactive Sandbox Active'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => permissionsSheetRef.current?.present()}
              className="px-3 py-1.5 rounded-full bg-well flex-row items-center gap-1"
            >
              <Text className="text-[12px] font-semibold text-ink">Setup</Text>
              <ExternalLink size={12} color={tokens.inkMuted} />
            </Pressable>
          </View>

          <View className="flex-row gap-2">
            <View className="flex-1 rounded-[14px] bg-well p-3">
              <Text className="text-[11px] font-semibold uppercase text-ink-muted">
                Accessibility
              </Text>
              <Text
                className={`text-[14px] font-bold-italic mt-1 ${
                  permissions.accessibilityEnabled
                    ? 'text-success'
                    : 'text-ink-secondary'
                }`}
              >
                {permissions.accessibilityEnabled ? 'Active' : 'Off'}
              </Text>
            </View>
            <View className="flex-1 rounded-[14px] bg-well p-3">
              <Text className="text-[11px] font-semibold uppercase text-ink-muted">
                Floating HUD
              </Text>
              <Text
                className={`text-[14px] font-bold-italic mt-1 ${
                  permissions.overlayEnabled
                    ? 'text-success'
                    : 'text-ink-secondary'
                }`}
              >
                {permissions.overlayEnabled ? 'Granted' : 'Pending'}
              </Text>
            </View>
          </View>
        </View>

        {/* Default Playback & Recorder Preferences (react-hook-form + zod) */}
        <View className="bg-card border border-border-subtle rounded-[20px] p-4 gap-4">
          <View>
            <Text className="text-[15px] font-semibold text-ink">
              Playback & Recorder Defaults
            </Text>
            <Text className="text-[12px] font-sans text-ink-secondary mt-0.5">
              Validated presets applied to newly recorded flows
            </Text>
          </View>

          <View className="gap-2">
            <Text className="text-[13px] font-semibold text-ink-secondary">
              Default Speed
            </Text>
            <Controller
              control={control}
              name="defaultSpeedMultiplier"
              render={({ field: { value, onChange } }) => (
                <View className="flex-row flex-wrap gap-2">
                  {SPEED_PRESETS.map((spd) => (
                    <Chip
                      key={spd}
                      label={`${spd}×`}
                      selected={value === spd}
                      onPress={() => onChange(spd)}
                    />
                  ))}
                </View>
              )}
            />
          </View>

          <View className="gap-2">
            <Text className="text-[13px] font-semibold text-ink-secondary">
              Start Countdown
            </Text>
            <Controller
              control={control}
              name="defaultCountdownSeconds"
              render={({ field: { value, onChange } }) => (
                <View className="flex-row flex-wrap gap-2">
                  {COUNTDOWN_PRESETS.map((sec) => (
                    <Chip
                      key={sec}
                      label={sec === 0 ? 'Instant' : `${sec}s`}
                      selected={value === sec}
                      onPress={() => onChange(sec)}
                    />
                  ))}
                </View>
              )}
            />
          </View>

          <Controller
            control={control}
            name="defaultLoopDelayMs"
            render={({ field: { value, onChange } }) => (
              <FormField
                label="Default Loop Delay (ms)"
                keyboardType="numeric"
                value={String(value)}
                onChangeText={(txt) => {
                  const parsed = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                  onChange(Number.isNaN(parsed) ? 0 : parsed);
                }}
                error={errors.defaultLoopDelayMs?.message}
              />
            )}
          />

          <View className="gap-2.5">
            <Controller
              control={control}
              name="showTouchMarkers"
              render={({ field: { value, onChange } }) => (
                <View className="flex-row items-center justify-between py-1">
                  <View className="flex-1 pr-3">
                    <Text className="text-[14px] font-semibold text-ink">
                      Visual Touch Ripples
                    </Text>
                    <Text className="text-[12px] font-sans text-ink-muted">
                      Show lime markers where TapFlow taps
                    </Text>
                  </View>
                  <Switch
                    value={value}
                    onValueChange={onChange}
                    trackColor={{
                      false: tokens.well,
                      true: tokens.accentStroke,
                    }}
                    thumbColor={tokens.ink}
                  />
                </View>
              )}
            />

            <Controller
              control={control}
              name="hapticsEnabled"
              render={({ field: { value, onChange } }) => (
                <View className="flex-row items-center justify-between py-1">
                  <View className="flex-1 pr-3">
                    <Text className="text-[14px] font-semibold text-ink">
                      Haptic Feedback
                    </Text>
                    <Text className="text-[12px] font-sans text-ink-muted">
                      Subtle pulse on capture and replay steps
                    </Text>
                  </View>
                  <Switch
                    value={value}
                    onValueChange={onChange}
                    trackColor={{
                      false: tokens.well,
                      true: tokens.accentStroke,
                    }}
                    thumbColor={tokens.ink}
                  />
                </View>
              )}
            />

            <Controller
              control={control}
              name="minimizeOnRecord"
              render={({ field: { value, onChange } }) => (
                <View className="flex-row items-center justify-between py-1">
                  <View className="flex-1 pr-3">
                    <Text className="text-[14px] font-semibold text-ink">
                      Auto-Minimize on Android Record
                    </Text>
                    <Text className="text-[12px] font-sans text-ink-muted">
                      Switch straight to your home screen with floating HUD
                    </Text>
                  </View>
                  <Switch
                    value={value}
                    onValueChange={onChange}
                    trackColor={{
                      false: tokens.well,
                      true: tokens.accentStroke,
                    }}
                    thumbColor={tokens.ink}
                  />
                </View>
              )}
            />
          </View>

          <PillButton
            label="Save Defaults"
            variant="primary"
            leftIcon={<Check size={17} color={tokens.onAccent} strokeWidth={2.5} />}
            onPress={() => {
              void handleSubmit(onSubmitSettings)();
            }}
          />
        </View>

        {/* Backup & Data Management */}
        <View className="bg-card border border-border-subtle rounded-[20px] p-4 gap-2.5">
          <Text className="text-[15px] font-semibold text-ink mb-1">
            Flows Portability
          </Text>

          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <PillButton
                label="Import JSON"
                variant="secondary"
                compact
                leftIcon={<Upload size={15} color={tokens.ink} />}
                onPress={() => importSheetRef.current?.present()}
              />
            </View>
            <View className="flex-1">
              <PillButton
                label="Export Sample"
                variant="secondary"
                compact
                leftIcon={<Download size={15} color={tokens.ink} />}
                onPress={() => exportSheetRef.current?.present()}
              />
            </View>
          </View>

          <Pressable
            onPress={() => resetSheetRef.current?.present()}
            className="mt-1 py-3 rounded-full bg-danger-tint flex-row items-center justify-center gap-2 active:opacity-80"
          >
            <RotateCcw size={15} color={tokens.danger} />
            <Text className="text-[13px] font-semibold text-danger">
              Reset Demo Flows & Stats
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <EdgeFadeShadows />
      <FloatingHeader
        variant="dashboard"
        title="Settings"
        subtitle="Engine & Preferences"
        onPermissionsPress={() => permissionsSheetRef.current?.present()}
      />

      <PermissionsSheet sheetRef={permissionsSheetRef} />

      <SuccessSheet
        sheetRef={successSheetRef}
        title={successInfo.title}
        description={successInfo.description}
      />

      <ConfirmDeleteSheet
        sheetRef={resetSheetRef}
        title="Reset demo data?"
        description="This restores the starter automation flows and clears custom history entries."
        confirmLabel="Reset Data"
        onConfirm={() => {
          void automationEngine.stopPlayback();
          resetDemoData();
        }}
      />

      {/* Import Flow JSON Bottom Sheet (Zod validated) */}
      <DetachedBottomSheet sheetRef={importSheetRef} scrollable>
        <View className="gap-4">
          <View>
            <Text className="text-[18px] font-semibold text-ink">
              Import Flow JSON
            </Text>
            <Text className="text-[12px] font-sans text-ink-secondary mt-0.5">
              Validated strictly against TapFlow&apos;s Zod flow schema
            </Text>
          </View>

          <FormField
            label="Flow JSON Payload"
            placeholder='{"name":"My Flow","category":"custom","targetAppName":"Spotify","actions":[...]}'
            value={importJson}
            onChangeText={(txt) => {
              setImportJson(txt);
              if (importError) setImportError(null);
            }}
            multiline
            error={importError ?? undefined}
          />

          <View className="gap-2">
            <PillButton
              label="Validate & Import"
              variant="primary"
              onPress={handleImportSubmit}
            />
            <PillButton
              label="Cancel"
              variant="ghost"
              onPress={() => importSheetRef.current?.dismiss()}
            />
          </View>
        </View>
      </DetachedBottomSheet>

      {/* Export Sample Preview Bottom Sheet */}
      <DetachedBottomSheet sheetRef={exportSheetRef} scrollable>
        <View className="gap-3">
          <Text className="text-[18px] font-semibold text-ink">
            Exported Flow JSON
          </Text>
          <View className="rounded-[14px] bg-card-outlined border border-border-subtle p-3">
            <Text selectable className="text-[11px] font-sans text-ink-secondary">
              {sampleExportJson}
            </Text>
          </View>
          <PillButton
            label="Done"
            variant="primary"
            onPress={() => exportSheetRef.current?.dismiss()}
          />
        </View>
      </DetachedBottomSheet>
    </View>
  );
}
