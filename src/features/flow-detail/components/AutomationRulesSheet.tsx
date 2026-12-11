import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { CalendarClock, Check, Smartphone, Zap } from 'lucide-react-native';
import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { AppPickerModal } from '@/shared/components/AppPickerModal';
import { AppSwitch } from '@/shared/components/AppSwitch';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { PillButton } from '@/shared/components/PillButton';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { useAppIcon } from '@/shared/services/appIconCache';
import type {
  FlowScheduleConfig,
  FlowTriggerConfig,
} from '@/shared/types/flow';

interface AutomationRulesSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  initialSchedule?: FlowScheduleConfig;
  initialTrigger?: FlowTriggerConfig;
  defaultPackageName: string;
  defaultAppName: string;
  onSave: (rules: {
    schedule: FlowScheduleConfig;
    trigger: FlowTriggerConfig;
  }) => void;
}

const DELAY_PRESETS = [1, 5, 15, 30];
const DAILY_HOURS = [8, 12, 18, 22];

export function AutomationRulesSheet({
  sheetRef,
  initialSchedule,
  initialTrigger,
  defaultPackageName,
  defaultAppName,
  onSave,
}: AutomationRulesSheetProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const [schedEnabled, setSchedEnabled] = useState(
    initialSchedule?.enabled ?? false
  );
  const [schedMode, setSchedMode] = useState<'delay' | 'daily'>(
    initialSchedule?.mode ?? 'delay'
  );
  const [delayMinutes, setDelayMinutes] = useState(
    initialSchedule?.delayMinutes ?? 5
  );
  const [dailyHour, setDailyHour] = useState(initialSchedule?.dailyHour ?? 8);

  const [triggerEnabled, setTriggerEnabled] = useState(
    initialTrigger?.enabled ?? false
  );
  const [triggerPkg, setTriggerPkg] = useState(
    initialTrigger?.packageName ?? defaultPackageName
  );
  const [triggerApp, setTriggerApp] = useState(
    initialTrigger?.appName ?? defaultAppName
  );
  const [pickerOpen, setPickerOpen] = useState(false);

  const triggerIconUri = useAppIcon(triggerPkg);

  const handleSave = () => {
    let nextRunAt: number | null = null;
    if (schedEnabled) {
      if (schedMode === 'delay') {
        nextRunAt = Date.now() + delayMinutes * 60_000;
      } else {
        const target = new Date();
        target.setHours(dailyHour, 0, 0, 0);
        if (target.getTime() <= Date.now()) {
          target.setDate(target.getDate() + 1);
        }
        nextRunAt = target.getTime();
      }
    }

    sheetRef.current?.dismiss();
    onSave({
      schedule: {
        enabled: schedEnabled,
        mode: schedMode,
        delayMinutes,
        dailyHour,
        dailyMinute: 0,
        nextRunAt,
      },
      trigger: {
        enabled: triggerEnabled && Boolean(triggerPkg) && triggerPkg !== 'com.tapflow.custom',
        packageName: triggerPkg,
        appName: triggerApp,
      },
    });
  };

  return (
    <>
      <DetachedSheet sheetRef={sheetRef} scrollable>
        <View className="gap-5">
          <Text className={`text-[18px] font-bold text-ink ${textAlign}`}>
            {t('detail.rulesTitle')}
          </Text>

          {/* ReMouse Schedule section */}
          <View className="gap-3">
            <View className={`${rowDir} items-center justify-between`}>
              <View className={`${rowDir} items-center gap-2`}>
                <CalendarClock size={17} color={tokens.accentInk} />
                <Text className="text-[14px] font-bold text-ink">
                  {t('detail.scheduleSection')}
                </Text>
              </View>
              <AppSwitch
                value={schedEnabled}
                onValueChange={setSchedEnabled}
                accessibilityLabel={t('detail.scheduleSection')}
              />
            </View>

            {schedEnabled ? (
              <View className="gap-2.5">
                <View className={`${rowDir} gap-2`}>
                  {(['delay', 'daily'] as const).map((m) => {
                    const active = schedMode === m;
                    return (
                      <ScalePressable
                        key={m}
                        scaleTo={0.95}
                        containerClassName="flex-1"
                        onPress={() => setSchedMode(m)}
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
                          {m === 'delay'
                            ? t('detail.scheduleAfter')
                            : t('detail.scheduleDaily')}
                        </Text>
                      </ScalePressable>
                    );
                  })}
                </View>

                {schedMode === 'delay' ? (
                  <View className={`${rowDir} gap-2`}>
                    {DELAY_PRESETS.map((min) => {
                      const active = delayMinutes === min;
                      return (
                        <ScalePressable
                          key={min}
                          scaleTo={0.94}
                          containerClassName="flex-1"
                          onPress={() => setDelayMinutes(min)}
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
                ) : (
                  <View className={`${rowDir} gap-2`}>
                    {DAILY_HOURS.map((hr) => {
                      const active = dailyHour === hr;
                      return (
                        <ScalePressable
                          key={hr}
                          scaleTo={0.94}
                          containerClassName="flex-1"
                          onPress={() => setDailyHour(hr)}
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
                            {`${String(hr).padStart(2, '0')}:00`}
                          </Text>
                        </ScalePressable>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}
          </View>

          {/* ReMouse Trigger section */}
          <View className="gap-3">
            <View className={`${rowDir} items-center justify-between`}>
              <View className={`${rowDir} items-center gap-2`}>
                <Zap size={17} color={tokens.accentInk} />
                <Text className="text-[14px] font-bold text-ink">
                  {t('detail.triggerSection')}
                </Text>
              </View>
              <AppSwitch
                value={triggerEnabled}
                onValueChange={setTriggerEnabled}
                accessibilityLabel={t('detail.triggerEnable')}
              />
            </View>

            {triggerEnabled ? (
              <ScalePressable
                scaleTo={0.98}
                onPress={() => setPickerOpen(true)}
                className={`${rowDir} items-center gap-3 bg-well rounded-[16px] px-4 py-3`}
              >
                {triggerIconUri ? (
                  <Image
                    source={{ uri: triggerIconUri }}
                    className="w-8 h-8 rounded-[9px]"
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
                    {triggerApp || t('detail.triggerPickApp')}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className={`text-[11px] font-sans text-ink-muted ${textAlign}`}
                  >
                    {t('detail.triggerEnable')}
                  </Text>
                </View>
              </ScalePressable>
            ) : null}
          </View>

          <View className="gap-2 pt-1">
            <PillButton
              label={t('detail.saveRules')}
              variant="primary"
              leftIcon={<Check size={17} color={tokens.onAccent} strokeWidth={2.5} />}
              onPress={handleSave}
            />
            <PillButton
              label={t('flows.cancel')}
              variant="ghost"
              onPress={() => sheetRef.current?.dismiss()}
            />
          </View>
        </View>
      </DetachedSheet>

      <AppPickerModal
        visible={pickerOpen}
        selectedPackageName={triggerPkg}
        onClose={() => setPickerOpen(false)}
        onSelect={(app) => {
          setTriggerPkg(app.packageName);
          setTriggerApp(app.appName);
          setPickerOpen(false);
        }}
      />
    </>
  );
}
