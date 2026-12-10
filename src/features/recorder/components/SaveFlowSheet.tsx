import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { FormField } from '@/shared/components/FormField';
import { PillButton } from '@/shared/components/PillButton';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import {
  saveFlowSchema,
  type SaveFlowValues,
} from '@/shared/schemas/flowSchemas';

interface SaveFlowSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  stepCount: number;
  initialValues: SaveFlowValues;
  title?: string;
  submitLabel?: string;
  onSubmit: (values: SaveFlowValues) => void;
  onDismiss?: () => void;
}

const SPEEDS = [0.5, 1, 1.5, 2];
const REPEATS = [
  { label: '1×', value: 1 },
  { label: '3×', value: 3 },
  { label: '5×', value: 5 },
  { label: '∞', value: 0 },
];

export function SaveFlowSheet({
  sheetRef,
  stepCount,
  initialValues,
  title,
  submitLabel,
  onSubmit,
  onDismiss,
}: SaveFlowSheetProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SaveFlowValues>({
    resolver: zodResolver(saveFlowSchema),
    defaultValues: initialValues,
  });

  useEffect(() => {
    reset(initialValues);
  }, [initialValues, reset]);

  const handleValid = (values: SaveFlowValues) => {
    sheetRef.current?.dismiss();
    onSubmit(values);
  };

  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <DetachedSheet sheetRef={sheetRef} scrollable onDismiss={onDismiss}>
      <View className="gap-4">
        <View className={`${rowDir} items-center justify-between`}>
          <Text className="text-[18px] font-bold text-ink">
            {title ?? t('recorder.saveTitle')}
          </Text>
          <View className="px-3 py-1 rounded-full bg-well">
            <Text className="text-[12px] font-semibold text-accent-ink">
              {t('flows.stepsCount', { count: stepCount })}
            </Text>
          </View>
        </View>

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
                        active
                          ? 'bg-accent'
                          : tokens.isDark
                            ? 'bg-card'
                            : 'bg-well'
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
                        active
                          ? 'bg-accent'
                          : tokens.isDark
                            ? 'bg-card'
                            : 'bg-well'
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

        <View className="gap-2 pt-1">
          <PillButton
            label={submitLabel ?? t('recorder.saveSubmit')}
            variant="primary"
            leftIcon={<Check size={17} color={tokens.onAccent} strokeWidth={2.5} />}
            onPress={() => {
              void handleSubmit(handleValid)();
            }}
          />
          <PillButton
            label={t('flows.cancel')}
            variant="ghost"
            onPress={() => sheetRef.current?.dismiss()}
          />
        </View>
      </View>
    </DetachedSheet>
  );
}
