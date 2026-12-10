import React from 'react';
import { Text, View } from 'react-native';
import { PillButton } from '@/shared/components/PillButton';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
}: EmptyStateProps) {
  return (
    <View className="w-full items-center px-2 py-10">
      <View className="w-16 h-16 rounded-full bg-well items-center justify-center mb-4">
        {icon}
      </View>

      <Text className="text-[18px] font-bold text-ink text-center">
        {title}
      </Text>

      <Text className="text-[13px] font-sans text-ink-secondary text-center mt-1.5 mb-6 px-4 leading-5">
        {description}
      </Text>

      {actionLabel && onAction ? (
        <PillButton
          label={actionLabel}
          variant="primary"
          fullWidth
          leftIcon={actionIcon}
          onPress={onAction}
        />
      ) : null}
    </View>
  );
}
