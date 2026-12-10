import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react-native';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Switch, Text, View } from 'react-native';
import { PillButton } from '@/shared/components/PillButton';
import { useDesignTokens } from '@/shared/constants/theme';
import {
  defaultSettingsSchema,
  type DefaultSettingsValues,
} from '@/shared/schemas/flowSchemas';

interface DefaultsFormCardProps {
  initialValues: DefaultSettingsValues;
  onSave: (values: DefaultSettingsValues) => void;
}

const SPEEDS = [0.5, 1, 1.5, 2];
const COUNTDOWNS = [0, 1, 2, 3];

export function DefaultsFormCard({
  initialValues,
  onSave,
}: DefaultsFormCardProps) {
  const tokens = useDesignTokens();

  const { control, handleSubmit } = useForm<DefaultSettingsValues>({
    resolver: zodResolver(defaultSettingsSchema),
    defaultValues: initialValues,
  });

  return (
    <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-4">
      <Text className="text-[16px] font-bold text-ink">
        Recorder & Replay Defaults
      </Text>

      <View className="gap-2">
        <Text className="text-[13px] font-semibold text-ink-secondary">
          Default Speed
        </Text>
        <Controller
          control={control}
          name="defaultSpeedMultiplier"
          render={({ field: { value, onChange } }) => (
            <View className="flex-row gap-2">
              {SPEEDS.map((spd) => {
                const active = value === spd;
                return (
                  <Pressable
                    key={spd}
                    onPress={() => onChange(spd)}
                    className={`flex-1 h-10 rounded-full items-center justify-center ${
                      active ? 'bg-accent' : 'bg-well'
                    }`}
                  >
                    <Text
                      className={`text-[13px] ${
                        active
                          ? 'font-semibold text-on-accent'
                          : 'font-medium text-ink-secondary'
                      }`}
                    >
                      {spd}×
                    </Text>
                  </Pressable>
                );
              })}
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
            <View className="flex-row gap-2">
              {COUNTDOWNS.map((sec) => {
                const active = value === sec;
                return (
                  <Pressable
                    key={sec}
                    onPress={() => onChange(sec)}
                    className={`flex-1 h-10 rounded-full items-center justify-center ${
                      active ? 'bg-accent' : 'bg-well'
                    }`}
                  >
                    <Text
                      className={`text-[13px] ${
                        active
                          ? 'font-semibold text-on-accent'
                          : 'font-medium text-ink-secondary'
                      }`}
                    >
                      {sec === 0 ? 'Now' : `${sec}s`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </View>

      <View className="gap-2">
        <Controller
          control={control}
          name="showTouchMarkers"
          render={({ field: { value, onChange } }) => (
            <View className="flex-row items-center justify-between py-1">
              <Text className="text-[14px] font-medium text-ink">
                Show Touch Markers
              </Text>
              <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ false: tokens.well, true: tokens.accentStroke }}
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
              <Text className="text-[14px] font-medium text-ink">
                Haptic Feedback
              </Text>
              <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ false: tokens.well, true: tokens.accentStroke }}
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
              <Text className="text-[14px] font-medium text-ink">
                Auto-Minimize When Recording
              </Text>
              <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ false: tokens.well, true: tokens.accentStroke }}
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
          void handleSubmit(onSave)();
        }}
      />
    </View>
  );
}
