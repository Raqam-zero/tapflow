import React from 'react';
import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { Text, View } from 'react-native';
import { FormField } from '@/shared/components/FormField';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useAppI18n } from '@/shared/i18n';
import type { SaveFlowValues } from '@/shared/schemas/flowSchemas';

interface RecorderDetailsFormProps {
  control: Control<SaveFlowValues>;
  errors: FieldErrors<SaveFlowValues>;
}

const SPEEDS = [0.5, 1, 1.5, 2];
const REPEATS = [
  { label: '1×', value: 1 },
  { label: '3×', value: 3 },
  { label: '5×', value: 5 },
  { label: '∞', value: 0 },
];

export function RecorderDetailsForm({
  control,
  errors,
}: RecorderDetailsFormProps) {
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <View className="bg-card rounded-[24px] p-4 gap-3.5">
      <Controller
        control={control}
        name="name"
        render={({ field: { value, onChange } }) => (
          <FormField
            label={t('recorder.flowNameLabel')}
            placeholder={t('recorder.flowNamePlaceholder')}
            value={value}
            onChangeText={onChange}
            error={errors.name?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="targetAppName"
        render={({ field: { value, onChange } }) => (
          <FormField
            label={t('recorder.targetAppLabel')}
            placeholder={t('recorder.targetAppPlaceholder')}
            value={value}
            onChangeText={onChange}
            error={errors.targetAppName?.message}
          />
        )}
      />

      <View className="gap-1.5">
        <Text className={`text-[12px] font-semibold text-ink-secondary ${textAlign}`}>
          {t('recorder.speedLabel')}
        </Text>
        <Controller
          control={control}
          name="speedMultiplier"
          render={({ field: { value, onChange } }) => (
            <View className={`${rowDir} gap-2`}>
              {SPEEDS.map((spd) => {
                const active = value === spd;
                return (
                  <ScalePressable
                    key={spd}
                    scaleTo={0.94}
                    containerClassName="flex-1"
                    onPress={() => onChange(spd)}
                    className={`h-9 rounded-full items-center justify-center ${
                      active ? 'bg-accent' : 'bg-transparent'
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
                  </ScalePressable>
                );
              })}
            </View>
          )}
        />
      </View>

      <View className="gap-1.5">
        <Text className={`text-[12px] font-semibold text-ink-secondary ${textAlign}`}>
          {t('recorder.repeatLabel')}
        </Text>
        <Controller
          control={control}
          name="repeatCount"
          render={({ field: { value, onChange } }) => (
            <View className={`${rowDir} gap-2`}>
              {REPEATS.map((opt) => {
                const active = value === opt.value;
                return (
                  <ScalePressable
                    key={opt.value}
                    scaleTo={0.94}
                    containerClassName="flex-1"
                    onPress={() => onChange(opt.value)}
                    className={`h-9 rounded-full items-center justify-center ${
                      active ? 'bg-accent' : 'bg-transparent'
                    }`}
                  >
                    <Text
                      className={`text-[13px] ${
                        active
                          ? 'font-semibold text-on-accent'
                          : 'font-medium text-ink-secondary'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </ScalePressable>
                );
              })}
            </View>
          )}
        />
      </View>
    </View>
  );
}
