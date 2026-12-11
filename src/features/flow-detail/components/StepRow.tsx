import {
  ArrowUpDown,
  Bell,
  Clock,
  CornerUpLeft,
  Crosshair,
  Fingerprint,
  Globe,
  Home,
  Hourglass,
  Keyboard,
  Layers,
  MousePointerClick,
  MoveRight,
  Pencil,
  ScanSearch,
  Smartphone,
  Trash2,
} from 'lucide-react-native';
import React from 'react';
import { Image, Text, View } from 'react-native';
import Sortable from 'react-native-sortables';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { useAppIcon } from '@/shared/services/appIconCache';
import type { ActionType, FlowAction } from '@/shared/types/flow';
import { formatCoordPercent, formatDurationMs } from '@/shared/utils/formatters';

interface StepRowProps {
  step: FlowAction;
  index: number;
  active: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function renderActionIcon(type: ActionType, color: string) {
  switch (type) {
    case 'app_launch':
      return <Smartphone size={17} color={color} />;
    case 'wait_app':
      return <Hourglass size={17} color={color} />;
    case 'open_url':
      return <Globe size={17} color={color} />;
    case 'click_element':
      return <Crosshair size={17} color={color} />;
    case 'wait_element':
      return <ScanSearch size={17} color={color} />;
    case 'show_message':
      return <Bell size={17} color={color} />;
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
  active,
  onEdit,
  onDelete,
}: StepRowProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const launchIconUri = useAppIcon(
    step.type === 'app_launch' || step.type === 'wait_app'
      ? step.packageName
      : null
  );
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const meta =
    step.type === 'app_launch' || step.type === 'wait_app'
      ? step.appName ?? step.packageName ?? t(`actions.${step.type}`)
      : step.type === 'open_url'
        ? step.url ?? step.textValue ?? 'https://'
        : step.type === 'click_element' || step.type === 'wait_element'
          ? step.viewId?.split('/').pop() ?? step.textValue ?? step.targetLabel ?? t(`actions.${step.type}`)
          : step.type === 'show_message'
            ? `"${step.textValue ?? step.targetLabel ?? ''}"`
            : step.type === 'swipe'
              ? `${formatCoordPercent(step.x)},${formatCoordPercent(step.y)} → ${formatCoordPercent(step.endX ?? step.x)},${formatCoordPercent(step.endY ?? step.y)}`
              : step.type === 'wait'
                ? `${t('actions.wait')} ${formatDurationMs(step.durationMs)}`
                : step.type === 'text_input'
                  ? `"${step.textValue ?? ''}"`
                  : step.type === 'back' || step.type === 'home' || step.type === 'recents'
                    ? t(`actions.${step.type}`)
                    : `${formatCoordPercent(step.x)} · ${formatCoordPercent(step.y)}`;

  return (
    <View
      className={`rounded-[18px] p-3.5 ${rowDir} items-center gap-3 border ${
        active
          ? 'bg-accent-tint border-accent-stroke'
          : 'bg-card border-border-subtle'
      }`}
    >
      <Sortable.Handle>
        <View className="w-8 h-10 items-center justify-center">
          <ArrowUpDown size={16} color={tokens.inkMuted} />
        </View>
      </Sortable.Handle>

      {launchIconUri ? (
        <Image
          source={{ uri: launchIconUri }}
          className="w-10 h-10 rounded-[12px]"
          resizeMode="cover"
        />
      ) : (
        <View
          className={`w-10 h-10 rounded-[12px] items-center justify-center ${
            active ? 'bg-accent' : 'bg-well'
          }`}
        >
          {renderActionIcon(step.type, active ? tokens.onAccent : tokens.ink)}
        </View>
      )}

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

      <View className="flex-row items-center gap-1.5">
        <ScalePressable
          accessibilityLabel="Edit step"
          onPress={onEdit}
          hitSlop={6}
          scaleTo={0.9}
          className="w-8 h-8 rounded-full bg-well items-center justify-center"
        >
          <Pencil size={14} color={tokens.ink} />
        </ScalePressable>

        <ScalePressable
          accessibilityLabel="Delete step"
          onPress={onDelete}
          hitSlop={6}
          scaleTo={0.9}
          className="w-8 h-8 rounded-full bg-danger-tint items-center justify-center"
        >
          <Trash2 size={14} color={tokens.danger} />
        </ScalePressable>
      </View>
    </View>
  );
}
