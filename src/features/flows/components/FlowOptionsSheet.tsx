import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Copy, Play, Share2, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { AutomationFlow } from '@/shared/types/flow';

interface FlowOptionsSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  flow: AutomationFlow | null;
  onReplay: (flow: AutomationFlow) => void;
  onDuplicate: (flow: AutomationFlow) => void;
  onExport: (flow: AutomationFlow) => void;
  onRequestDelete: (flow: AutomationFlow) => void;
}

export function FlowOptionsSheet({
  sheetRef,
  flow,
  onReplay,
  onDuplicate,
  onExport,
  onRequestDelete,
}: FlowOptionsSheetProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <DetachedSheet sheetRef={sheetRef}>
      {flow ? (
        <View className="gap-1">
          <View className="mb-2 px-1">
            <Text className={`text-[12px] font-medium text-ink-muted ${textAlign}`}>
              {flow.targetAppName} · {t('flows.stepsCount', { count: flow.actions.length })}
            </Text>
            <Text className={`text-[18px] font-bold text-ink mt-0.5 ${textAlign}`}>
              {flow.name}
            </Text>
          </View>

          <ScalePressable
            scaleTo={0.97}
            onPress={() => {
              sheetRef.current?.dismiss();
              onReplay(flow);
            }}
            className={`${rowDir} items-center gap-3.5 px-2 py-3.5 rounded-[14px] bg-transparent`}
          >
            <Play size={18} color={tokens.accentInk} fill={tokens.accentInk} />
            <Text className="text-[15px] font-semibold text-ink">
              {t('flows.replayNow')}
            </Text>
          </ScalePressable>

          <ScalePressable
            scaleTo={0.97}
            onPress={() => {
              sheetRef.current?.dismiss();
              onDuplicate(flow);
            }}
            className={`${rowDir} items-center gap-3.5 px-2 py-3.5 rounded-[14px] bg-transparent`}
          >
            <Copy size={18} color={tokens.inkSecondary} />
            <Text className="text-[15px] font-semibold text-ink">
              {t('flows.duplicate')}
            </Text>
          </ScalePressable>

          <ScalePressable
            scaleTo={0.97}
            onPress={() => {
              sheetRef.current?.dismiss();
              onExport(flow);
            }}
            className={`${rowDir} items-center gap-3.5 px-2 py-3.5 rounded-[14px] bg-transparent`}
          >
            <Share2 size={18} color={tokens.inkSecondary} />
            <Text className="text-[15px] font-semibold text-ink">
              {t('flows.exportScript')}
            </Text>
          </ScalePressable>

          <ScalePressable
            scaleTo={0.97}
            onPress={() => {
              sheetRef.current?.dismiss();
              onRequestDelete(flow);
            }}
            className={`${rowDir} items-center gap-3.5 px-2 py-3.5 rounded-[14px] bg-transparent`}
          >
            <Trash2 size={18} color={tokens.danger} />
            <Text className="text-[15px] font-semibold text-danger">
              {t('flows.deleteRecording')}
            </Text>
          </ScalePressable>
        </View>
      ) : null}
    </DetachedSheet>
  );
}
