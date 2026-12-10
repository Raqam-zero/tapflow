import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Layers } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { DetachedBottomSheet } from '@/components/sheets/DetachedBottomSheet';
import { Chip } from '@/components/ui/Chip';
import { FormField } from '@/components/ui/FormField';
import { PillButton } from '@/components/ui/PillButton';
import { CATEGORY_META, useDesignTokens } from '@/constants/theme';
import {
  saveFlowFormSchema,
  type SaveFlowFormValues,
} from '@/schemas/flowSchemas';
import type { FlowCategory } from '@/types/flow';

interface SaveRecordingSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  stepCount: number;
  initialValues?: Partial<SaveFlowFormValues>;
  mode?: 'create' | 'edit';
  onSubmitValues: (values: SaveFlowFormValues) => void;
  onDismiss?: () => void;
}

const CATEGORIES: FlowCategory[] = [
  'social',
  'productivity',
  'gaming',
  'system',
  'custom',
];

const SPEED_OPTIONS = [0.5, 1, 1.5, 2];
const REPEAT_OPTIONS = [
  { label: '1×', value: 1 },
  { label: '3×', value: 3 },
  { label: '5×', value: 5 },
  { label: 'Loop ∞', value: 0 },
];

export function SaveRecordingSheet({
  sheetRef,
  stepCount,
  initialValues,
  mode = 'create',
  onSubmitValues,
  onDismiss,
}: SaveRecordingSheetProps) {
  const tokens = useDesignTokens();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SaveFlowFormValues>({
    resolver: zodResolver(saveFlowFormSchema),
    defaultValues: {
      name: initialValues?.name ?? '',
      category: initialValues?.category ?? 'productivity',
      targetAppName: initialValues?.targetAppName ?? 'WhatsApp',
      targetPackageName: initialValues?.targetPackageName ?? 'com.whatsapp',
      speedMultiplier: initialValues?.speedMultiplier ?? 1,
      repeatCount: initialValues?.repeatCount ?? 1,
      loopDelayMs: initialValues?.loopDelayMs ?? 800,
      notes: initialValues?.notes ?? '',
    },
  });

  useEffect(() => {
    reset({
      name: initialValues?.name ?? '',
      category: initialValues?.category ?? 'productivity',
      targetAppName: initialValues?.targetAppName ?? 'WhatsApp',
      targetPackageName: initialValues?.targetPackageName ?? 'com.whatsapp',
      speedMultiplier: initialValues?.speedMultiplier ?? 1,
      repeatCount: initialValues?.repeatCount ?? 1,
      loopDelayMs: initialValues?.loopDelayMs ?? 800,
      notes: initialValues?.notes ?? '',
    });
  }, [
    initialValues?.name,
    initialValues?.category,
    initialValues?.targetAppName,
    initialValues?.targetPackageName,
    initialValues?.speedMultiplier,
    initialValues?.repeatCount,
    initialValues?.loopDelayMs,
    initialValues?.notes,
    reset,
  ]);

  const onValidSubmit = (values: SaveFlowFormValues) => {
    sheetRef.current?.dismiss();
    onSubmitValues(values);
  };

  return (
    <DetachedBottomSheet
      sheetRef={sheetRef}
      scrollable
      maxDynamicContentSize={660}
      onDismiss={onDismiss}
    >
      <View className="gap-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-[18px] font-semibold text-ink">
              {mode === 'edit' ? 'Edit Flow Details' : 'Confirm & Save Recording'}
            </Text>
            <Text className="text-[12px] font-sans text-ink-secondary mt-0.5">
              {mode === 'edit'
                ? 'Update name, target app, and default replay speed'
                : 'Name your captured sequence so you can replay it anytime'}
            </Text>
          </View>
          <View className="px-3 py-1.5 rounded-full bg-accent-tint flex-row items-center gap-1.5">
            <Layers size={13} color={tokens.accentInk} />
            <Text className="text-[12px] font-bold-italic text-accent-ink">
              {stepCount} steps
            </Text>
          </View>
        </View>

        <Controller
          control={control}
          name="name"
          render={({ field: { value, onChange } }) => (
            <FormField
              label="Flow Name"
              placeholder="e.g. Morning WhatsApp Check"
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
              label="Target App"
              placeholder="e.g. Instagram, Spotify, Settings"
              value={value}
              onChangeText={onChange}
              error={errors.targetAppName?.message}
            />
          )}
        />

        <View className="gap-2">
          <Text className="text-[13px] font-semibold text-ink-secondary">
            Category
          </Text>
          <Controller
            control={control}
            name="category"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <Chip
                    key={cat}
                    label={CATEGORY_META[cat].label}
                    selected={value === cat}
                    onPress={() => onChange(cat)}
                  />
                ))}
              </View>
            )}
          />
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-semibold text-ink-secondary">
            Replay Speed
          </Text>
          <Controller
            control={control}
            name="speedMultiplier"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row gap-2">
                {SPEED_OPTIONS.map((spd) => (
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
            Repeat Cycles
          </Text>
          <Controller
            control={control}
            name="repeatCount"
            render={({ field: { value, onChange } }) => (
              <View className="flex-row flex-wrap gap-2">
                {REPEAT_OPTIONS.map((opt) => (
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

        <Controller
          control={control}
          name="notes"
          render={({ field: { value, onChange } }) => (
            <FormField
              label="Notes (Optional)"
              placeholder="What should this macro accomplish?"
              value={value ?? ''}
              onChangeText={onChange}
              multiline
              error={errors.notes?.message}
            />
          )}
        />

        <View className="gap-2 pt-1">
          <PillButton
            label={mode === 'edit' ? 'Save Changes' : 'Confirm & Save Flow'}
            variant="primary"
            leftIcon={<CheckCircle2 size={18} color={tokens.onAccent} />}
            onPress={() => {
              void handleSubmit(onValidSubmit)();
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
