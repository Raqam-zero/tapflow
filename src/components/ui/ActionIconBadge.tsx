import {
  Clock,
  CornerUpLeft,
  Fingerprint,
  Home,
  Keyboard,
  Layers,
  MoveRight,
  MousePointerClick,
  Smartphone,
  Sparkles,
} from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useDesignTokens } from '@/constants/theme';
import type { ActionType } from '@/types/flow';

interface ActionIconBadgeProps {
  type: ActionType;
  size?: 'sm' | 'md';
  active?: boolean;
}

export function ActionIconBadge({
  type,
  size = 'md',
  active = false,
}: ActionIconBadgeProps) {
  const tokens = useDesignTokens();

  const iconSize = size === 'sm' ? 14 : 17;
  const boxClass = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';

  const getColor = () => {
    if (active) return tokens.onAccent;
    switch (type) {
      case 'app_launch':
        return tokens.accentInk;
      case 'tap':
      case 'double_tap':
        return tokens.info;
      case 'long_press':
        return tokens.badgePurple;
      case 'swipe':
        return tokens.badgeOrange;
      case 'text_input':
        return tokens.success;
      case 'wait':
        return tokens.warning;
      default:
        return tokens.inkSecondary;
    }
  };

  const color = getColor();

  const renderIcon = () => {
    switch (type) {
      case 'app_launch':
        return <Smartphone size={iconSize} color={color} />;
      case 'tap':
        return <MousePointerClick size={iconSize} color={color} />;
      case 'double_tap':
        return <Sparkles size={iconSize} color={color} />;
      case 'long_press':
        return <Fingerprint size={iconSize} color={color} />;
      case 'swipe':
        return <MoveRight size={iconSize} color={color} />;
      case 'text_input':
        return <Keyboard size={iconSize} color={color} />;
      case 'back':
        return <CornerUpLeft size={iconSize} color={color} />;
      case 'home':
        return <Home size={iconSize} color={color} />;
      case 'recents':
        return <Layers size={iconSize} color={color} />;
      case 'wait':
        return <Clock size={iconSize} color={color} />;
    }
  };

  return (
    <View
      className={`${boxClass} rounded-[10px] items-center justify-center ${
        active ? 'bg-accent' : 'bg-well'
      }`}
    >
      {renderIcon()}
    </View>
  );
}
