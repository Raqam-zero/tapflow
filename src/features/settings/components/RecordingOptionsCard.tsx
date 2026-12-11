import React from 'react';
import { Text, View } from 'react-native';
import { AppSwitch } from '@/shared/components/AppSwitch';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useAppI18n } from '@/shared/i18n';
import { useSettingsStore } from '@/shared/store/useSettingsStore';
import type { OnCompleteAction, RecordingMode } from '@/shared/types/flow';

export function RecordingOptionsCard() {
  const { t, isRTL } = useAppI18n();
  const recordingMode = useSettingsStore((s) => s.recordingMode);
  const recordClicks = useSettingsStore((s) => s.recordClicks);
  const recordScrolls = useSettingsStore((s) => s.recordScrolls);
  const recordText = useSettingsStore((s) => s.recordText);
  const recordDelays = useSettingsStore((s) => s.recordDelays);
  const defaultOnComplete = useSettingsStore((s) => s.defaultOnComplete);
  const updateRecordingFilters = useSettingsStore(
    (s) => s.updateRecordingFilters
  );

  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const modes: { key: RecordingMode; label: string }[] = [
    { key: 'smart', label: t('settings.smartModeLabel') },
    { key: 'normal', label: t('settings.normalModeLabel') },
  ];

  const completionOptions: { key: OnCompleteAction; label: string }[] = [
    { key: 'return_app', label: t('detail.onCompleteReturn') },
    { key: 'stay', label: t('detail.onCompleteStay') },
    { key: 'home', label: t('detail.onCompleteHome') },
  ];

  return (
    <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-4">
      <Text className={`text-[16px] font-bold text-ink ${textAlign}`}>
        {t('settings.recordingOptionsTitle')}
      </Text>

      <View className="gap-2">
        <Text className={`text-[13px] font-semibold text-ink-secondary ${textAlign}`}>
          {t('settings.recordingModeLabel')}
        </Text>
        <View className={`${rowDir} gap-2`}>
          {modes.map((item) => {
            const active = recordingMode === item.key;
            return (
              <ScalePressable
                key={item.key}
                scaleTo={0.95}
                containerClassName="flex-1"
                onPress={() =>
                  updateRecordingFilters({ recordingMode: item.key })
                }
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
      </View>

      <View className="gap-2">
        <View className={`${rowDir} items-center justify-between py-1`}>
          <Text className="text-[14px] font-medium text-ink">
            {t('settings.recordClicks')}
          </Text>
          <AppSwitch
            value={recordClicks}
            onValueChange={(next) =>
              updateRecordingFilters({ recordClicks: next })
            }
            accessibilityLabel={t('settings.recordClicks')}
          />
        </View>

        <View className={`${rowDir} items-center justify-between py-1`}>
          <Text className="text-[14px] font-medium text-ink">
            {t('settings.recordScrolls')}
          </Text>
          <AppSwitch
            value={recordScrolls}
            onValueChange={(next) =>
              updateRecordingFilters({ recordScrolls: next })
            }
            accessibilityLabel={t('settings.recordScrolls')}
          />
        </View>

        <View className={`${rowDir} items-center justify-between py-1`}>
          <Text className="text-[14px] font-medium text-ink">
            {t('settings.recordText')}
          </Text>
          <AppSwitch
            value={recordText}
            onValueChange={(next) => updateRecordingFilters({ recordText: next })}
            accessibilityLabel={t('settings.recordText')}
          />
        </View>

        <View className={`${rowDir} items-center justify-between py-1`}>
          <Text className="text-[14px] font-medium text-ink">
            {t('settings.recordDelays')}
          </Text>
          <AppSwitch
            value={recordDelays}
            onValueChange={(next) =>
              updateRecordingFilters({ recordDelays: next })
            }
            accessibilityLabel={t('settings.recordDelays')}
          />
        </View>
      </View>

      <View className="gap-2">
        <Text className={`text-[13px] font-semibold text-ink-secondary ${textAlign}`}>
          {t('settings.onCompleteDefault')}
        </Text>
        <View className={`${rowDir} gap-2`}>
          {completionOptions.map((item) => {
            const active = defaultOnComplete === item.key;
            return (
              <ScalePressable
                key={item.key}
                scaleTo={0.94}
                containerClassName="flex-1"
                onPress={() =>
                  updateRecordingFilters({ defaultOnComplete: item.key })
                }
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
                  {item.label}
                </Text>
              </ScalePressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
