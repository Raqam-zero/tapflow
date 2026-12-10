import {
  ArrowDown,
  ArrowUp,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ActionIconBadge } from '@/components/ui/ActionIconBadge';
import { ACTION_TYPE_LABELS, useDesignTokens } from '@/constants/theme';
import type { FlowAction } from '@/types/flow';
import { formatCoordPercent, formatDurationMs } from '@/utils/formatters';

interface ActionStepRowProps {
  action: FlowAction;
  index: number;
  total: number;
  isActive?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

export function ActionStepRow({
  action,
  index,
  total,
  isActive = false,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: ActionStepRowProps) {
  const tokens = useDesignTokens();

  const detailMeta = (() => {
    if (action.type === 'app_launch') {
      return action.packageName ?? action.appName ?? 'App launch';
    }
    if (action.type === 'swipe') {
      return `${formatCoordPercent(action.x)},${formatCoordPercent(action.y)} → ${formatCoordPercent(action.endX ?? action.x)},${formatCoordPercent(action.endY ?? action.y)}`;
    }
    if (action.type === 'text_input') {
      return `"${action.textValue ?? ''}"`;
    }
    if (action.type === 'wait') {
      return `Hold ${formatDurationMs(action.durationMs)}`;
    }
    if (action.type === 'back' || action.type === 'home' || action.type === 'recents') {
      return 'System navigation';
    }
    return `X ${formatCoordPercent(action.x)} · Y ${formatCoordPercent(action.y)}`;
  })();

  return (
    <View
      className={`rounded-[16px] p-3.5 mb-2.5 flex-row items-center gap-3 border ${
        isActive
          ? 'bg-accent-tint border-accent-stroke'
          : 'bg-card border-border-subtle'
      }`}
    >
      <View className="items-center">
        <ActionIconBadge type={action.type} active={isActive} />
        <Text className="text-[10px] font-bold-italic text-ink-muted mt-1">
          #{index + 1}
        </Text>
      </View>

      <View className="flex-1">
        <View className="flex-row items-center gap-1.5">
          <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
            {ACTION_TYPE_LABELS[action.type] ?? action.type}
          </Text>
          <Text className="text-[11px] font-sans text-ink-muted">
            · +{formatDurationMs(action.delayMs)}
          </Text>
        </View>

        <Text numberOfLines={1} className="text-[14px] font-semibold text-ink mt-0.5">
          {action.targetLabel || ACTION_TYPE_LABELS[action.type]}
        </Text>

        <Text numberOfLines={1} className="text-[12px] font-sans text-ink-secondary mt-0.5">
          {detailMeta}
        </Text>
      </View>

      <View className="flex-row items-center gap-1">
        {onMoveUp && index > 0 ? (
          <Pressable
            accessibilityLabel="Move step up"
            onPress={onMoveUp}
            hitSlop={6}
            className="w-8 h-8 rounded-full bg-well items-center justify-center active:opacity-70"
          >
            <ArrowUp size={14} color={tokens.inkSecondary} />
          </Pressable>
        ) : null}

        {onMoveDown && index < total - 1 ? (
          <Pressable
            accessibilityLabel="Move step down"
            onPress={onMoveDown}
            hitSlop={6}
            className="w-8 h-8 rounded-full bg-well items-center justify-center active:opacity-70"
          >
            <ArrowDown size={14} color={tokens.inkSecondary} />
          </Pressable>
        ) : null}

        {onEdit ? (
          <Pressable
            accessibilityLabel="Edit step"
            onPress={onEdit}
            hitSlop={6}
            className="w-8 h-8 rounded-full bg-well items-center justify-center active:opacity-70"
          >
            <Pencil size={14} color={tokens.ink} />
          </Pressable>
        ) : null}

        {onDelete ? (
          <Pressable
            accessibilityLabel="Delete step"
            onPress={onDelete}
            hitSlop={6}
            className="w-8 h-8 rounded-full bg-danger-tint items-center justify-center active:opacity-70"
          >
            <Trash2 size={14} color={tokens.danger} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
