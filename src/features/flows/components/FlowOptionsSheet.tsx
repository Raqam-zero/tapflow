import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Copy, Play, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { useDesignTokens } from '@/shared/constants/theme';
import type { AutomationFlow } from '@/shared/types/flow';

interface FlowOptionsSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  flow: AutomationFlow | null;
  onReplay: (flow: AutomationFlow) => void;
  onDuplicate: (flow: AutomationFlow) => void;
  onRequestDelete: (flow: AutomationFlow) => void;
}

export function FlowOptionsSheet({
  sheetRef,
  flow,
  onReplay,
  onDuplicate,
  onRequestDelete,
}: FlowOptionsSheetProps) {
  const tokens = useDesignTokens();

  return (
    <DetachedSheet sheetRef={sheetRef}>
      {flow ? (
        <View className="gap-2.5">
          <View className="mb-1.5">
            <Text className="text-[12px] font-medium text-ink-muted">
              {flow.targetAppName} · {flow.actions.length} steps
            </Text>
            <Text className="text-[18px] font-bold text-ink mt-0.5">
              {flow.name}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              sheetRef.current?.dismiss();
              onReplay(flow);
            }}
            className="flex-row items-center gap-3 p-3.5 rounded-[14px] bg-card border border-border-subtle active:opacity-80"
          >
            <Play size={17} color={tokens.accentInk} fill={tokens.accentInk} />
            <Text className="text-[14px] font-semibold text-ink">
              Replay Now
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              sheetRef.current?.dismiss();
              onDuplicate(flow);
            }}
            className="flex-row items-center gap-3 p-3.5 rounded-[14px] bg-card border border-border-subtle active:opacity-80"
          >
            <Copy size={17} color={tokens.inkSecondary} />
            <Text className="text-[14px] font-semibold text-ink">
              Duplicate
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              sheetRef.current?.dismiss();
              onRequestDelete(flow);
            }}
            className="flex-row items-center gap-3 p-3.5 rounded-[14px] bg-danger-tint active:opacity-80"
          >
            <Trash2 size={17} color={tokens.danger} />
            <Text className="text-[14px] font-semibold text-danger">
              Delete Recording
            </Text>
          </Pressable>
        </View>
      ) : null}
    </DetachedSheet>
  );
}
