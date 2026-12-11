import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Text, View } from 'react-native';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { FormField } from '@/shared/components/FormField';
import { PillButton } from '@/shared/components/PillButton';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import {
  editStepSchema,
  type EditStepValues,
} from '@/shared/schemas/flowSchemas';
import type { ActionType, FlowAction } from '@/shared/types/flow';

interface EditStepSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  step: FlowAction | null;
  onSave: (stepId: string, patch: Partial<FlowAction>) => void;
}

const STEP_TYPES: ActionType[] = [
  'tap',
  'double_tap',
  'long_press',
  'swipe',
  'text_input',
  'click_element',
  'wait_element',
  'open_url',
  'app_launch',
  'wait_app',
  'show_message',
  'wait',
  'back',
  'home',
];

const COORD_TYPES = new Set<ActionType>([
  'tap',
  'double_tap',
  'long_press',
  'swipe',
  'text_input',
  'click_element',
]);

const TEXT_TYPES = new Set<ActionType>([
  'text_input',
  'show_message',
  'click_element',
  'wait_element',
]);

const VIEW_ID_TYPES = new Set<ActionType>([
  'tap',
  'click_element',
  'wait_element',
  'text_input',
]);

export function EditStepSheet({ sheetRef, step, onSave }: EditStepSheetProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditStepValues>({
    resolver: zodResolver(editStepSchema),
    defaultValues: {
      type: 'tap',
      targetLabel: 'Tap',
      delayMs: 350,
      durationMs: 90,
      xPercent: 50,
      yPercent: 50,
      endXPercent: 50,
      endYPercent: 30,
      textValue: '',
      url: '',
      packageName: '',
      viewId: '',
    },
  });

  const currentType = useWatch({ control, name: 'type' });

  useEffect(() => {
    if (!step) return;
    reset({
      type: step.type,
      targetLabel: step.targetLabel ?? t(`actions.${step.type}`),
      delayMs: Math.round(step.delayMs),
      durationMs: Math.round(step.durationMs),
      xPercent: Math.round(step.x * 100),
      yPercent: Math.round(step.y * 100),
      endXPercent: step.endX != null ? Math.round(step.endX * 100) : 50,
      endYPercent: step.endY != null ? Math.round(step.endY * 100) : 30,
      textValue: step.textValue ?? '',
      url: step.url ?? '',
      packageName: step.packageName ?? '',
      viewId: step.viewId ?? '',
    });
  }, [step, reset, t]);

  const submit = (values: EditStepValues) => {
    if (!step) return;
    sheetRef.current?.dismiss();
    onSave(step.id, {
      type: values.type,
      targetLabel: values.targetLabel,
      delayMs: values.delayMs,
      durationMs: values.durationMs,
      x: values.xPercent / 100,
      y: values.yPercent / 100,
      endX:
        values.type === 'swipe' && values.endXPercent != null
          ? values.endXPercent / 100
          : null,
      endY:
        values.type === 'swipe' && values.endYPercent != null
          ? values.endYPercent / 100
          : null,
      textValue: values.textValue?.trim() || null,
      url: values.url?.trim() || null,
      packageName: values.packageName?.trim() || step.packageName || null,
      viewId: values.viewId?.trim() || null,
    });
  };

  return (
    <DetachedSheet sheetRef={sheetRef} scrollable>
      <View className="gap-4">
        <Text className={`text-[18px] font-bold text-ink ${textAlign}`}>
          {t('detail.editStep')}
        </Text>

        <Controller
          control={control}
          name="type"
          render={({ field: { value, onChange } }) => (
            <View className={`${rowDir} flex-wrap gap-1.5`}>
              {STEP_TYPES.map((typeItem) => {
                const active = value === typeItem;
                return (
                  <ScalePressable
                    key={typeItem}
                    scaleTo={0.94}
                    onPress={() => onChange(typeItem)}
                    className={`h-8 px-3 rounded-full items-center justify-center ${
                      active ? 'bg-accent' : 'bg-well'
                    }`}
                  >
                    <Text
                      className={`text-[11px] ${
                        active
                          ? 'font-semibold text-on-accent'
                          : 'font-medium text-ink-secondary'
                      }`}
                    >
                      {t(`actions.${typeItem}`)}
                    </Text>
                  </ScalePressable>
                );
              })}
            </View>
          )}
        />

        <Controller
          control={control}
          name="targetLabel"
          render={({ field: { value, onChange } }) => (
            <FormField
              label={t('detail.stepLabel')}
              value={value}
              onChangeText={onChange}
              error={errors.targetLabel?.message}
            />
          )}
        />

        {TEXT_TYPES.has(currentType) ? (
          <Controller
            control={control}
            name="textValue"
            render={({ field: { value, onChange } }) => (
              <FormField
                label={t('detail.stepTextLabel')}
                value={value ?? ''}
                onChangeText={onChange}
              />
            )}
          />
        ) : null}

        {currentType === 'open_url' ? (
          <Controller
            control={control}
            name="url"
            render={({ field: { value, onChange } }) => (
              <FormField
                label={t('detail.stepUrlLabel')}
                placeholder="https://example.com"
                autoCapitalize="none"
                value={value ?? ''}
                onChangeText={onChange}
              />
            )}
          />
        ) : null}

        {VIEW_ID_TYPES.has(currentType) ? (
          <Controller
            control={control}
            name="viewId"
            render={({ field: { value, onChange } }) => (
              <FormField
                label={t('detail.stepViewIdLabel')}
                placeholder="com.app:id/button_send"
                autoCapitalize="none"
                value={value ?? ''}
                onChangeText={onChange}
              />
            )}
          />
        ) : null}

        <View className={`${rowDir} gap-3`}>
          <View className="flex-1">
            <Controller
              control={control}
              name="delayMs"
              render={({ field: { value, onChange } }) => (
                <FormField
                  label={t('detail.delayBefore')}
                  keyboardType="numeric"
                  value={String(value)}
                  onChangeText={(txt) => {
                    const n = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                    onChange(Number.isNaN(n) ? 0 : n);
                  }}
                  error={errors.delayMs?.message}
                />
              )}
            />
          </View>
          <View className="flex-1">
            <Controller
              control={control}
              name="durationMs"
              render={({ field: { value, onChange } }) => (
                <FormField
                  label={t('detail.duration')}
                  keyboardType="numeric"
                  value={String(value)}
                  onChangeText={(txt) => {
                    const n = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                    onChange(Number.isNaN(n) ? 0 : n);
                  }}
                  error={errors.durationMs?.message}
                />
              )}
            />
          </View>
        </View>

        {COORD_TYPES.has(currentType) ? (
          <View className={`${rowDir} gap-3`}>
            <View className="flex-1">
              <Controller
                control={control}
                name="xPercent"
                render={({ field: { value, onChange } }) => (
                  <FormField
                    label="X (%)"
                    keyboardType="numeric"
                    value={String(value)}
                    onChangeText={(txt) => {
                      const n = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                      onChange(Number.isNaN(n) ? 0 : Math.min(100, n));
                    }}
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Controller
                control={control}
                name="yPercent"
                render={({ field: { value, onChange } }) => (
                  <FormField
                    label="Y (%)"
                    keyboardType="numeric"
                    value={String(value)}
                    onChangeText={(txt) => {
                      const n = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                      onChange(Number.isNaN(n) ? 0 : Math.min(100, n));
                    }}
                  />
                )}
              />
            </View>
          </View>
        ) : null}

        {currentType === 'swipe' ? (
          <View className={`${rowDir} gap-3`}>
            <View className="flex-1">
              <Controller
                control={control}
                name="endXPercent"
                render={({ field: { value, onChange } }) => (
                  <FormField
                    label="End X (%)"
                    keyboardType="numeric"
                    value={String(value ?? 50)}
                    onChangeText={(txt) => {
                      const n = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                      onChange(Number.isNaN(n) ? 0 : Math.min(100, n));
                    }}
                  />
                )}
              />
            </View>
            <View className="flex-1">
              <Controller
                control={control}
                name="endYPercent"
                render={({ field: { value, onChange } }) => (
                  <FormField
                    label="End Y (%)"
                    keyboardType="numeric"
                    value={String(value ?? 30)}
                    onChangeText={(txt) => {
                      const n = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                      onChange(Number.isNaN(n) ? 0 : Math.min(100, n));
                    }}
                  />
                )}
              />
            </View>
          </View>
        ) : null}

        <View className="gap-2 pt-1">
          <PillButton
            label={t('detail.saveStep')}
            variant="primary"
            leftIcon={<Check size={17} color={tokens.onAccent} strokeWidth={2.5} />}
            onPress={() => {
              void handleSubmit(submit)();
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
