import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Text, View } from 'react-native';
import { DetachedBottomSheet } from '@/components/sheets/DetachedBottomSheet';
import { Chip } from '@/components/ui/Chip';
import { FormField } from '@/components/ui/FormField';
import { PillButton } from '@/components/ui/PillButton';
import { ACTION_TYPE_LABELS, useDesignTokens } from '@/constants/theme';
import {
  editStepFormSchema,
  type EditStepFormValues,
} from '@/schemas/flowSchemas';
import type { ActionType, FlowAction } from '@/types/flow';

interface EditStepSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  step: FlowAction | null;
  onSave: (stepId: string, patch: Partial<FlowAction>) => void;
}

const EDITABLE_TYPES: ActionType[] = [
  'tap',
  'double_tap',
  'long_press',
  'swipe',
  'app_launch',
  'text_input',
  'wait',
  'back',
];

export function EditStepSheet({ sheetRef, step, onSave }: EditStepSheetProps) {
  const tokens = useDesignTokens();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditStepFormValues>({
    resolver: zodResolver(editStepFormSchema),
    defaultValues: {
      type: 'tap',
      targetLabel: 'Tap Target',
      delayMs: 400,
      durationMs: 90,
      xPercent: 50,
      yPercent: 50,
      endXPercent: 50,
      endYPercent: 30,
      textValue: '',
    },
  });

  const currentType = useWatch({ control, name: 'type' });

  useEffect(() => {
    if (!step) return;
    reset({
      type: step.type,
      targetLabel: step.targetLabel ?? ACTION_TYPE_LABELS[step.type] ?? 'Step',
      delayMs: Math.round(step.delayMs),
      durationMs: Math.round(step.durationMs),
      xPercent: Math.round(step.x * 100),
      yPercent: Math.round(step.y * 100),
      endXPercent: step.endX != null ? Math.round(step.endX * 100) : 50,
      endYPercent: step.endY != null ? Math.round(step.endY * 100) : 30,
      textValue: step.textValue ?? '',
    });
  }, [step, reset]);

  const handleSave = (values: EditStepFormValues) => {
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
      textValue: values.type === 'text_input' ? values.textValue : null,
    });
  };

  return (
    <DetachedBottomSheet sheetRef={sheetRef} scrollable maxDynamicContentSize={640}>
      <View className="gap-4">
        <View>
          <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
            Step Inspector
          </Text>
          <Text className="text-[18px] font-semibold text-ink mt-0.5">
            Fine-Tune Recorded Action
          </Text>
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-semibold text-ink-secondary">
            Action Type
          </Text>
          <Controller
            control={control}
            name="type"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row flex-wrap gap-2">
                {EDITABLE_TYPES.map((t) => (
                  <Chip
                    key={t}
                    label={ACTION_TYPE_LABELS[t]}
                    selected={value === t}
                    onPress={() => onChange(t)}
                  />
                ))}
              </View>
            )}
          />
        </View>

        <Controller
          control={control}
          name="targetLabel"
          render={({ field: { value, onChange } }) => (
            <FormField
              label="Step Label"
              value={value}
              onChangeText={onChange}
              error={errors.targetLabel?.message}
            />
          )}
        />

        <View className="flex-row gap-3">
          <View className="flex-1">
            <Controller
              control={control}
              name="delayMs"
              render={({ field: { value, onChange } }) => (
                <FormField
                  label="Delay Before (ms)"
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
                  label="Hold / Stroke (ms)"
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

        {currentType !== 'wait' && currentType !== 'back' && currentType !== 'home' ? (
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Controller
                control={control}
                name="xPercent"
                render={({ field: { value, onChange } }) => (
                  <FormField
                    label="X Position (%)"
                    keyboardType="numeric"
                    value={String(value)}
                    onChangeText={(txt) => {
                      const n = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                      onChange(Number.isNaN(n) ? 0 : Math.min(100, n));
                    }}
                    error={errors.xPercent?.message}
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
                    label="Y Position (%)"
                    keyboardType="numeric"
                    value={String(value)}
                    onChangeText={(txt) => {
                      const n = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                      onChange(Number.isNaN(n) ? 0 : Math.min(100, n));
                    }}
                    error={errors.yPercent?.message}
                  />
                )}
              />
            </View>
          </View>
        ) : null}

        {currentType === 'swipe' ? (
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Controller
                control={control}
                name="endXPercent"
                render={({ field: { value, onChange } }) => (
                  <FormField
                    label="Swipe End X (%)"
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
                    label="Swipe End Y (%)"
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

        {currentType === 'text_input' ? (
          <Controller
            control={control}
            name="textValue"
            render={({ field: { value, onChange } }) => (
              <FormField
                label="Text to Type"
                placeholder="Message or query string"
                value={value ?? ''}
                onChangeText={onChange}
              />
            )}
          />
        ) : null}

        <View className="gap-2 pt-1">
          <PillButton
            label="Apply Changes"
            variant="primary"
            leftIcon={<Check size={17} color={tokens.onAccent} strokeWidth={2.5} />}
            onPress={() => {
              void handleSubmit(handleSave)();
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
