import React from 'react';
import { Pressable } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

interface ScalePressableProps extends Omit<PressableProps, 'style'> {
  scaleTo?: number;
  containerClassName?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const SPRING_CONFIG = { damping: 18, stiffness: 380, mass: 0.7 };

// Wraps Pressable with a subtle spring scale-down feedback on touch.
export function ScalePressable({
  scaleTo = 0.96,
  containerClassName,
  disabled,
  onPressIn,
  onPressOut,
  className,
  style,
  children,
  ...rest
}: ScalePressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      className={containerClassName}
      disabled={disabled}
      onPressIn={(e) => {
        if (!disabled) {
          scale.set(withSpring(scaleTo, SPRING_CONFIG));
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, SPRING_CONFIG));
        onPressOut?.(e);
      }}
      {...rest}
    >
      <Animated.View className={className} style={[animatedStyle, style]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
