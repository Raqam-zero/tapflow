import {
  ArrowDown,
  ArrowUp,
  Clock,
  CornerUpLeft,
  Fingerprint,
  Home,
  Keyboard,
  Layers,
  MousePointerClick,
  MoveRight,
  Pencil,
  Smartphone,
  Trash2,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { ActionType, FlowAction } from '@/shared/types/flow';
import { formatCoordPercent, formatDurationMs } from '@/shared/utils/formatters';

interface StepRowProps {
  step: FlowAction;
  index: number;
  total: number;
  active: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

function renderActionIcon(type: ActionType, color: string) {
  switch (type) {
    case 'app_launch':
      return <Smartphone size={17} color={color} />;
    case 'tap':
    case 'double_tap':
      return <MousePointerClick size={17} color={color} />;
    case 'long_press':
      return <Fingerprint size={17} color={color} />;
    case 'swipe':
      return <MoveRight size={17} color={color} />;
    case 'text_input':
      return <Keyboard size={17} color={color} />;
    case 'back':
      return <CornerUpLeft size={17} color={color} />;
    case 'home':
      return <Home size={17} color={color} />;
    case 'recents':
      return <Layers size={17} color={color} />;
    case 'wait':
      return <Clock size={17} color={color} />;
  }
}

export function StepRow({
  step,
  index,
  total,
  active,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: StepRowProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const meta =
    step.type === 'app_launch'
      ? step.packageName ?? step.appName ?? t('actions.app_launch')
      : step.type === 'swipe'
        ? `${formatCoordPercent(step.x)},${formatCoordPercent(step.y)} → ${formatCoordPercent(step.endX ?? step.x)},${formatCoordPercent(step.endY ?? step.y)}`
        : step.type === 'wait'
          ? `${t('actions.wait')} ${formatDurationMs(step.durationMs)}`
          : step.type === 'text_input'
            ? `"${step.textValue ?? ''}"`
            : `${formatCoordPercent(step.x)} · ${formatCoordPercent(step.y)}`;

  return (
    <View
      className={`rounded-[18px] p-3.5 mb-2.5 ${rowDir} items-center gap-3 border ${
        active
          ? 'bg-accent-tint border-accent-stroke'
          : 'bg-card border-border-subtle'
      }`}
    >
      <View
        className={`w-10 h-10 rounded-[12px] items-center justify-center ${
          active ? 'bg-accent' : 'bg-well'
        }`}
      >
        {renderActionIcon(step.type, active ? tokens.onAccent : tokens.ink)}
      </View>

      <View className="flex-1">
        <Text numberOfLines={1} className={`text-[14px] font-bold text-ink ${textAlign}`}>
          {index + 1}. {step.targetLabel || t(`actions.${step.type}`)}
        </Text>
        <Text
          numberOfLines={1}
          className={`text-[12px] font-sans text-ink-secondary mt-0.5 ${textAlign}`}
        >
          {meta} · +{formatDurationMs(step.delayMs)}
        </Text>
      </View>

      <View className="flex-row items-center gap-1">
        {index > 0 ? (
          <Pressable
            accessibilityLabel="Move up"
            onPress={onMoveUp}
            hitSlop={6}
            className="w-8 h-8 rounded-full bg-well items-center justify-center"
          >
            <ArrowUp size={14} color={tokens.inkSecondary} />
          </Pressable>
        ) : null}

        {index < total - 1 ? (
          <Pressable
            accessibilityLabel="Move down"
            onPress={onMoveDown}
            hitSlop={6}
            className="w-8 h-8 rounded-full bg-well items-center justify-center"
          >
            <ArrowDown size={14} color={tokens.inkSecondary} />
          </Pressable>
        ) : null}

        <Pressable
          accessibilityLabel="Edit step"
          onPress={onEdit}
          hitSlop={6}
          className="w-8 h-8 rounded-full bg-well items-center justify-center"
        >
          <Pencil size={14} color={tokens.ink} />
        </Pressable>

        <Pressable
          accessibilityLabel="Delete step"
          onPress={onDelete}
          hitSlop={6}
          className="w-8 h-8 rounded-full bg-danger-tint items-center justify-center"
        >
          <Trash2 size={14} color={tokens.danger} />
        </Pressable>
      </View>
    </View>
  );
}
