import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { Play } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Text, View } from 'react-native';
import { AppSwitch } from '@/shared/components/AppSwitch';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { PillButton } from '@/shared/components/PillButton';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import {
  playbackConfigSchema,
  type PlaybackConfigValues,
} from '@/shared/schemas/flowSchemas';
import type {
  OnCompleteAction,
  PlaybackConfig,
  RepeatMode,
} from '@/shared/types/flow';

interface PlaybackSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  initialConfig: PlaybackConfig;
  onStart: (values: PlaybackConfigValues) => void;
}

const SPEEDS = [0.5, 1, 1.5, 2, 3];
const REPEAT_COUNTS = [1, 3, 5, 10];
const DURATION_MINS = [1, 5, 15, 30];
const LOOP_INTERVALS = [
  { label: '0s', ms: 0 },
  { label: '1s', ms: 1000 },
  { label: '3s', ms: 3000 },
  { label: '5s', ms: 5000 },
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

  const normalizedInitial: PlaybackConfigValues = {
    ...initialConfig,
    repeatMode:
      initialConfig.repeatMode ??
      (initialConfig.repeatCount === 0 ? 'infinite' : 'count'),
    repeatDurationMinutes: initialConfig.repeatDurationMinutes ?? 5,
    onCompleteAction: initialConfig.onCompleteAction ?? 'return_app',
  };

  const { control, handleSubmit, reset, setValue } = useForm<PlaybackConfigValues>({
    resolver: zodResolver(playbackConfigSchema),
    defaultValues: normalizedInitial,
  });

  const repeatMode = useWatch({ control, name: 'repeatMode' }) ?? 'count';

  useEffect(() => {
    reset({
      ...initialConfig,
      repeatMode:
        initialConfig.repeatMode ??
        (initialConfig.repeatCount === 0 ? 'infinite' : 'count'),
      repeatDurationMinutes: initialConfig.repeatDurationMinutes ?? 5,
      onCompleteAction: initialConfig.onCompleteAction ?? 'return_app',
    });
  }, [initialConfig, reset]);

  const submit = (values: PlaybackConfigValues) => {
    sheetRef.current?.dismiss();
    const resolvedRepeatCount =
      values.repeatMode === 'infinite'
        ? 0
        : values.repeatMode === 'duration'
          ? 0
          : Math.max(1, values.repeatCount);
    onStart({
      ...values,
      repeatCount: resolvedRepeatCount,
    });
  };

  const repeatModes: { key: RepeatMode; label: string }[] = [
    { key: 'count', label: t('detail.repeatByCount') },
    { key: 'duration', label: t('detail.repeatByDuration') },
    { key: 'infinite', label: t('detail.repeatInfinite') },
  ];

  const onCompleteOptions: { key: OnCompleteAction; label: string }[] = [
    { key: 'return_app', label: t('detail.onCompleteReturn') },
    { key: 'stay', label: t('detail.onCompleteStay') },
    { key: 'home', label: t('detail.onCompleteHome') },
  ];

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
            {t('detail.repeatModeLabel')}
          </Text>
          <Controller
            control={control}
            name="repeatMode"
            render={({ field: { value, onChange } }) => (
              <View className={`${rowDir} gap-2`}>
                {repeatModes.map((opt) => {
                  const active = (value ?? 'count') === opt.key;
                  return (
                    <ScalePressable
                      key={opt.key}
                      scaleTo={0.94}
                      containerClassName="flex-1"
                      onPress={() => {
                        onChange(opt.key);
                        if (opt.key === 'count') {
                          setValue('repeatCount', Math.max(1, initialConfig.repeatCount || 1));
                        }
                      }}
                      className={`h-10 rounded-full items-center justify-center ${
                        active ? 'bg-accent' : 'bg-well'
                      }`}
                    >
                      <Text
                        className={`text-[12px] ${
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

          {repeatMode === 'count' ? (
            <Controller
              control={control}
              name="repeatCount"
              render={({ field: { value, onChange } }) => (
                <View className={`${rowDir} gap-2 mt-1`}>
                  {REPEAT_COUNTS.map((cnt) => {
                    const active = value === cnt;
                    return (
                      <ScalePressable
                        key={cnt}
                        scaleTo={0.94}
                        containerClassName="flex-1"
                        onPress={() => onChange(cnt)}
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
                          {cnt}×
                        </Text>
                      </ScalePressable>
                    );
                  })}
                </View>
              )}
            />
          ) : null}

          {repeatMode === 'duration' ? (
            <Controller
              control={control}
              name="repeatDurationMinutes"
              render={({ field: { value, onChange } }) => (
                <View className={`${rowDir} gap-2 mt-1`}>
                  {DURATION_MINS.map((min) => {
                    const active = (value ?? 5) === min;
                    return (
                      <ScalePressable
                        key={min}
                        scaleTo={0.94}
                        containerClassName="flex-1"
                        onPress={() => onChange(min)}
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
                          {t('detail.durationShort', { min })}
                        </Text>
                      </ScalePressable>
                    );
                  })}
                </View>
              )}
            />
          ) : null}
        </View>

        <View className="gap-2">
          <Text className={`text-[13px] font-semibold text-ink-secondary ${textAlign}`}>
            {t('detail.loopIntervalLabel')}
          </Text>
          <Controller
            control={control}
            name="loopDelayMs"
            render={({ field: { value, onChange } }) => (
              <View className={`${rowDir} gap-2`}>
                {LOOP_INTERVALS.map((item) => {
                  const active = value === item.ms;
                  return (
                    <ScalePressable
                      key={item.ms}
                      scaleTo={0.94}
                      containerClassName="flex-1"
                      onPress={() => onChange(item.ms)}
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
                        {item.label}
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
                        {sec === 0 ? t('detail.now') : `${sec}s`}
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
            {t('detail.onCompleteLabel')}
          </Text>
          <Controller
            control={control}
            name="onCompleteAction"
            render={({ field: { value, onChange } }) => (
              <View className={`${rowDir} gap-2`}>
                {onCompleteOptions.map((opt) => {
                  const active = (value ?? 'return_app') === opt.key;
                  return (
                    <ScalePressable
                      key={opt.key}
                      scaleTo={0.94}
                      containerClassName="flex-1"
                      onPress={() => onChange(opt.key)}
                      className={`h-10 rounded-full items-center justify-center px-2 ${
                        active ? 'bg-accent' : 'bg-well'
                      }`}
                    >
                      <Text
                        numberOfLines={1}
                        className={`text-[11px] ${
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

        <Controller
          control={control}
          name="showTouchMarkers"
          render={({ field: { value, onChange } }) => (
            <View
              className={`${rowDir} items-center justify-between py-1 px-1 bg-transparent`}
            >
              <Text className="text-[14px] font-semibold text-ink">
                {t('detail.showMarkers')}
              </Text>
              <AppSwitch
                value={value}
                onValueChange={onChange}
                accessibilityLabel={t('detail.showMarkers')}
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
