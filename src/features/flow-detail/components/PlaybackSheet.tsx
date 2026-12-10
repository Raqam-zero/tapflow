import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { Play } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Switch, Text, View } from 'react-native';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { PillButton } from '@/shared/components/PillButton';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import {
  playbackConfigSchema,
  type PlaybackConfigValues,
} from '@/shared/schemas/flowSchemas';
import type { PlaybackConfig } from '@/shared/types/flow';

interface PlaybackSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  initialConfig: PlaybackConfig;
  onStart: (values: PlaybackConfigValues) => void;
}

const SPEEDS = [0.5, 1, 1.5, 2, 3];
const REPEATS = [
  { label: '1×', value: 1 },
  { label: '3×', value: 3 },
  { label: '5×', value: 5 },
  { label: '∞', value: 0 },
];
const COUNTDOWNS = [0, 1, 2, 3];

export function PlaybackSheet({
  sheetRef,
  initialConfig,
  onStart,
}: PlaybackSheetProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const { control, handleSubmit, reset } = useForm<PlaybackConfigValues>({
    resolver: zodResolver(playbackConfigSchema),
    defaultValues: initialConfig,
  });

  useEffect(() => {
    reset(initialConfig);
  }, [initialConfig, reset]);

  const submit = (values: PlaybackConfigValues) => {
    sheetRef.current?.dismiss();
    onStart(values);
  };

  return (
    <DetachedSheet sheetRef={sheetRef} scrollable>
      <View className="gap-4">
        <Text className={`text-[18px] font-bold text-ink ${textAlign}`}>
          {t('detail.replayOptions')}
        </Text>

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

        <View className="gap-2">
          <Text className={`text-[13px] font-semibold text-ink-secondary ${textAlign}`}>
            {t('detail.countdown')}
          </Text>
          <Controller
            control={control}
            name="countdownSeconds"
            render={({ field: { value, onChange } }) => (
              <View className={`${rowDir} gap-2`}>
                {COUNTDOWNS.map((sec) => {
                  const active = value === sec;
                  return (
                    <ScalePressable
                      key={sec}
                      scaleTo={0.94}
                      containerClassName="flex-1"
                      onPress={() => onChange(sec)}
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
                        {sec === 0 ? t('detail.now') : `${sec}s`}
                      </Text>
                    </ScalePressable>
                  );
                })}
              </View>
            )}
          />
        </View>

        <Controller
          control={control}
          name="showTouchMarkers"
          render={({ field: { value, onChange } }) => (
            <View
              className={`${rowDir} items-center justify-between py-2 px-1 bg-transparent`}
            >
              <Text className="text-[14px] font-semibold text-ink">
                {t('detail.showMarkers')}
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

        <View className="gap-2 pt-1">
          <PillButton
            label={t('detail.startReplay')}
            variant="primary"
            leftIcon={
              <Play size={16} color={tokens.onAccent} fill={tokens.onAccent} />
            }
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
