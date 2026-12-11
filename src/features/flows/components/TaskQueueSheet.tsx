import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { ListOrdered, Play } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { PillButton } from '@/shared/components/PillButton';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { AutomationFlow } from '@/shared/types/flow';

interface TaskQueueSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  flows: AutomationFlow[];
  onRunQueue: (selected: AutomationFlow[]) => void;
}

export function TaskQueueSheet({
  sheetRef,
  flows,
  onRunQueue,
}: TaskQueueSheetProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleFlow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleRun = () => {
    const ordered = selectedIds
      .map((id) => flows.find((f) => f.id === id))
      .filter((f): f is AutomationFlow => Boolean(f));
    if (ordered.length === 0) return;
    sheetRef.current?.dismiss();
    setSelectedIds([]);
    onRunQueue(ordered);
  };

  return (
    <DetachedSheet sheetRef={sheetRef} scrollable>
      <View className="gap-4">
        <View className="gap-1">
          <View className={`${rowDir} items-center gap-2`}>
            <ListOrdered size={18} color={tokens.accentInk} />
            <Text className={`text-[18px] font-bold text-ink ${textAlign}`}>
              {t('flows.taskQueueTitle')}
            </Text>
          </View>
          <Text className={`text-[12px] font-sans text-ink-secondary ${textAlign}`}>
            {t('flows.taskQueueHint')}
          </Text>
        </View>

        <View className="gap-2">
          {flows.map((flow) => {
            const orderIdx = selectedIds.indexOf(flow.id);
            const selected = orderIdx >= 0;
            return (
              <ScalePressable
                key={flow.id}
                scaleTo={0.98}
                onPress={() => toggleFlow(flow.id)}
                className={`${rowDir} items-center gap-3 rounded-[16px] px-3.5 py-3 ${
                  selected ? 'bg-accent-tint' : 'bg-well'
                }`}
              >
                <View
                  className={`w-7 h-7 rounded-full items-center justify-center ${
                    selected ? 'bg-accent' : 'bg-card'
                  }`}
                >
                  <Text
                    className={`text-[12px] font-bold ${
                      selected ? 'text-on-accent' : 'text-ink-muted'
                    }`}
                  >
                    {selected ? orderIdx + 1 : '·'}
                  </Text>
                </View>

                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className={`text-[14px] font-bold text-ink ${textAlign}`}
                  >
                    {flow.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className={`text-[12px] font-sans text-ink-secondary ${textAlign}`}
                  >
                    {flow.targetAppName} ·{' '}
                    {t('flows.stepsCount', { count: flow.actions.length })}
                  </Text>
                </View>
              </ScalePressable>
            );
          })}
        </View>

        <View className="gap-2 pt-1">
          <PillButton
            label={t('flows.runQueue', { count: selectedIds.length })}
            variant="primary"
            disabled={selectedIds.length === 0}
            leftIcon={
              <Play size={16} color={tokens.onAccent} fill={tokens.onAccent} />
            }
            onPress={handleRun}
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
