import { ChevronLeft, ChevronRight, Smartphone } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
} from 'react-hook-form';
import { Image, Text, View } from 'react-native';
import { AppPickerModal } from '@/shared/components/AppPickerModal';
import { FormField } from '@/shared/components/FormField';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { SaveFlowValues } from '@/shared/schemas/flowSchemas';
import { useAppIcon } from '@/shared/services/appIconCache';

interface RecorderDetailsFormProps {
  control: Control<SaveFlowValues>;
  errors: FieldErrors<SaveFlowValues>;
  setValue: UseFormSetValue<SaveFlowValues>;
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
  setValue,
}: RecorderDetailsFormProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedIconUri, setSelectedIconUri] = useState<string | null>(null);

  const targetAppName = useWatch({ control, name: 'targetAppName' });
  const targetPackageName = useWatch({ control, name: 'targetPackageName' });
  const cachedIconUri = useAppIcon(targetPackageName);
  const displayIconUri = selectedIconUri ?? cachedIconUri;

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

      <View className="gap-1.5">
        <Text className={`text-[13px] font-semibold text-ink-secondary ${textAlign}`}>
          {t('recorder.targetAppLabel')}
        </Text>
        <ScalePressable
          scaleTo={0.98}
          onPress={() => setPickerOpen(true)}
          className={`${rowDir} items-center gap-3 rounded-[14px] bg-well px-3.5 min-h-[50px] py-2`}
        >
          {displayIconUri ? (
            <Image
              source={{ uri: displayIconUri }}
              className="w-7 h-7 rounded-[8px]"
              resizeMode="cover"
            />
          ) : (
            <Smartphone size={18} color={tokens.accentInk} />
          )}
          <View className="flex-1">
            <Text
              numberOfLines={1}
              className={`text-[14px] font-semibold text-ink ${textAlign}`}
            >
              {targetAppName || t('recorder.selectTargetApp')}
            </Text>
            {targetPackageName && targetPackageName !== 'com.tapflow.custom' ? (
              <Text
                numberOfLines={1}
                className={`text-[11px] font-sans text-ink-muted ${textAlign}`}
              >
                {targetPackageName}
              </Text>
            ) : null}
          </View>
          {isRTL ? (
            <ChevronLeft size={18} color={tokens.inkMuted} />
          ) : (
            <ChevronRight size={18} color={tokens.inkMuted} />
          )}
        </ScalePressable>
        {errors.targetAppName?.message ? (
          <Text className={`text-[12px] font-medium text-danger ${textAlign}`}>
            {errors.targetAppName.message}
          </Text>
        ) : null}
      </View>

      <View className="gap-2">
        <Text className={`text-[13px] font-semibold text-ink-secondary ${textAlign}`}>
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
                    className={`h-10 rounded-full items-center justify-center ${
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
                  </ScalePressable>
                );
              })}
            </View>
          )}
        />
      </View>

      <View className="gap-2">
        <Text className={`text-[13px] font-semibold text-ink-secondary ${textAlign}`}>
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
                    className={`h-10 rounded-full items-center justify-center ${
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
                      {opt.label}
                    </Text>
                  </ScalePressable>
                );
              })}
            </View>
          )}
        />
      </View>

      <AppPickerModal
        visible={pickerOpen}
        selectedPackageName={targetPackageName}
        onSelect={(app) => {
          setValue('targetAppName', app.appName, { shouldValidate: true });
          setValue('targetPackageName', app.packageName);
          setSelectedIconUri(app.iconUri ?? null);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}
