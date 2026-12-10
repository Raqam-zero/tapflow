import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { Play, Smartphone, Sparkles } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Switch, Text, View } from 'react-native';
import { DetachedBottomSheet } from '@/components/sheets/DetachedBottomSheet';
import { Chip } from '@/components/ui/Chip';
import { FormField } from '@/components/ui/FormField';
import { PillButton } from '@/components/ui/PillButton';
import { useDesignTokens } from '@/constants/theme';
import {
  playbackConfigFormSchema,
  type PlaybackConfigFormValues,
} from '@/schemas/flowSchemas';
import { useRecorderStore } from '@/store/useRecorderStore';
import type { EngineMode, PlaybackConfig } from '@/types/flow';

interface PlaybackConfigSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  flowName: string;
  initialConfig: PlaybackConfig;
  onStartPlayback: (config: PlaybackConfigFormValues, mode: EngineMode) => void;
}

const SPEEDS = [0.5, 1, 1.5, 2, 3];
const REPEATS = [
  { label: 'Once', value: 1 },
  { label: '3×', value: 3 },
  { label: '5×', value: 5 },
  { label: '10×', value: 10 },
  { label: 'Loop ∞', value: 0 },
];
const COUNTDOWNS = [0, 1, 2, 3, 5];

export function PlaybackConfigSheet({
  sheetRef,
  flowName,
  initialConfig,
  onStartPlayback,
}: PlaybackConfigSheetProps) {
  const tokens = useDesignTokens();
  const permissions = useRecorderStore((s) => s.permissions);
  const canRunNative =
    permissions.isNativeAvailable && permissions.accessibilityEnabled;
  const [modeOverride, setModeOverride] = useState<EngineMode | null>(null);
  const selectedMode: EngineMode =
    modeOverride === 'native_android' && canRunNative
      ? 'native_android'
      : modeOverride === 'interactive_sandbox'
        ? 'interactive_sandbox'
        : canRunNative
          ? 'native_android'
          : 'interactive_sandbox';

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PlaybackConfigFormValues>({
    resolver: zodResolver(playbackConfigFormSchema),
    defaultValues: initialConfig,
  });

  useEffect(() => {
    reset(initialConfig);
  }, [initialConfig, reset]);

  const handleLaunch = (values: PlaybackConfigFormValues) => {
    sheetRef.current?.dismiss();
    onStartPlayback(values, selectedMode);
  };

  return (
    <DetachedBottomSheet sheetRef={sheetRef} scrollable maxDynamicContentSize={640}>
      <View className="gap-4">
        <View>
          <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
            Replay Configuration
          </Text>
          <Text className="text-[18px] font-semibold text-ink mt-0.5">
            {flowName}
          </Text>
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-semibold text-ink-secondary">
            Execution Target
          </Text>
          <View className="flex-row gap-2">
            <Chip
              label="Visual Stage"
              selected={selectedMode === 'interactive_sandbox'}
              leftIcon={
                <Sparkles
                  size={14}
                  color={
                    selectedMode === 'interactive_sandbox'
                      ? tokens.onAccent
                      : tokens.accentInk
                  }
                />
              }
              onPress={() => setModeOverride('interactive_sandbox')}
            />
            <Chip
              label={canRunNative ? 'Device Apps' : 'Device (Needs Android)'}
              selected={selectedMode === 'native_android'}
              leftIcon={
                <Smartphone
                  size={14}
                  color={
                    selectedMode === 'native_android'
                      ? tokens.onAccent
                      : tokens.inkMuted
                  }
                />
              }
              onPress={() => {
                if (canRunNative) setModeOverride('native_android');
              }}
            />
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-semibold text-ink-secondary">
            Speed Multiplier
          </Text>
          <Controller
            control={control}
            name="speedMultiplier"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row flex-wrap gap-2">
                {SPEEDS.map((spd) => (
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
            Repeat Count
          </Text>
          <Controller
            control={control}
            name="repeatCount"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row flex-wrap gap-2">
                {REPEATS.map((opt) => (
                  <Chip
                    key={opt.value}
                    label={opt.label}
                    selected={value === opt.value}
                    onPress={() => onChange(opt.value)}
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
            name="countdownSeconds"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row flex-wrap gap-2">
                {COUNTDOWNS.map((sec) => (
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
          name="loopDelayMs"
          render={({ field: { value, onChange } }) => (
            <FormField
              label="Delay Between Loops (ms)"
              keyboardType="numeric"
              value={String(value)}
              onChangeText={(txt) => {
                const parsed = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                onChange(Number.isNaN(parsed) ? 0 : parsed);
              }}
              error={errors.loopDelayMs?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="showTouchMarkers"
          render={({ field: { value, onChange } }) => (
            <View className="flex-row items-center justify-between py-2 px-3.5 rounded-[14px] bg-card border border-border-subtle">
              <View className="flex-1 pr-3">
                <Text className="text-[14px] font-semibold text-ink">
                  Show Touch Markers
                </Text>
                <Text className="text-[12px] font-sans text-ink-muted">
                  Highlight electric-lime touch pulses as steps execute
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

        <View className="gap-2 pt-1">
          <PillButton
            label="Start Replay"
            variant="primary"
            leftIcon={
              <Play size={16} color={tokens.onAccent} fill={tokens.onAccent} />
            }
            onPress={() => {
              void handleSubmit(handleLaunch)();
            }}
          />
          <PillButton
            label="Cancel"
            variant="ghost"
            onPress={() => sheetRef.current?.dismiss()}
          />
        </View>
      </View>
    </DetachedBottomSheet>
  );
}
