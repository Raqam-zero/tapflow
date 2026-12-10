import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { useDesignTokens } from '@/shared/constants/theme';
import type { FlowAction } from '@/shared/types/flow';

interface ReplayCanvasProps {
  actions: FlowAction[];
  isPlaying: boolean;
  activeAction: FlowAction | null;
  statusLabel: string;
  height?: number;
}

export function ReplayCanvas({
  actions,
  isPlaying,
  activeAction,
  statusLabel,
  height = 230,
}: ReplayCanvasProps) {
  const tokens = useDesignTokens();
  const [size, setSize] = useState({ width: 320, height });

  const cursorX = useSharedValue(160);
  const cursorY = useSharedValue(height / 2);
  const cursorOpacity = useSharedValue(0);
  const rippleScale = useSharedValue(0.6);

  // Animates the live touch cursor along the active tap or swipe vector during replay.
  useEffect(() => {
    if (!isPlaying || !activeAction) {
      cursorOpacity.set(withTiming(0, { duration: 160 }));
      return;
    }

    const sx = activeAction.x * size.width;
    const sy = activeAction.y * size.height;

    cursorOpacity.set(withTiming(1, { duration: 110 }));
    cursorX.set(withTiming(sx, { duration: 160, easing: Easing.out(Easing.cubic) }));
    cursorY.set(withTiming(sy, { duration: 160, easing: Easing.out(Easing.cubic) }));

    if (
      activeAction.type === 'swipe' &&
      activeAction.endX != null &&
      activeAction.endY != null
    ) {
      const ex = activeAction.endX * size.width;
      const ey = activeAction.endY * size.height;
      const moveMs = Math.max(220, Math.min(650, activeAction.durationMs));
      cursorX.set(
        withSequence(
          withTiming(sx, { duration: 100 }),
          withTiming(ex, { duration: moveMs, easing: Easing.inOut(Easing.cubic) })
        )
      );
      cursorY.set(
        withSequence(
          withTiming(sy, { duration: 100 }),
          withTiming(ey, { duration: moveMs, easing: Easing.inOut(Easing.cubic) })
        )
      );
    }

    rippleScale.set(
      withSequence(
        withTiming(0.6, { duration: 10 }),
        withTiming(1.5, { duration: 240, easing: Easing.out(Easing.quad) }),
        withTiming(0.85, { duration: 160 })
      )
    );
  }, [
    isPlaying,
    activeAction,
    size.width,
    size.height,
    cursorOpacity,
    cursorX,
    cursorY,
    rippleScale,
  ]);

  const cursorStyle = useAnimatedStyle(() => ({
    opacity: cursorOpacity.value,
    transform: [
      { translateX: cursorX.value - 20 },
      { translateY: cursorY.value - 20 },
      { scale: rippleScale.value },
    ],
  }));

  const visualSteps = actions.filter(
    (a) =>
      a.type === 'tap' ||
      a.type === 'double_tap' ||
      a.type === 'long_press' ||
      a.type === 'swipe'
  );

  return (
    <View
      onLayout={(e) => {
        const { width, height: h } = e.nativeEvent.layout;
        if (width > 0 && h > 0) setSize({ width, height: h });
      }}
      style={{ height }}
      className={`rounded-[24px] overflow-hidden bg-card border ${
        isPlaying ? 'border-accent-stroke' : 'border-border-subtle'
      }`}
    >
      <View className="px-4 py-3 flex-row items-center justify-between">
        <Text className="text-[12px] font-semibold text-ink-secondary">
          {statusLabel}
        </Text>
        <View
          className="w-2 h-2 rounded-full"
          style={{
            backgroundColor: isPlaying ? tokens.accentStroke : tokens.borderHandle,
          }}
        />
      </View>

      <Svg
        pointerEvents="none"
        width={size.width}
        height={size.height}
        style={StyleSheet.absoluteFill}
      >
        {visualSteps.map((step, i) => {
          const cx = step.x * size.width;
          const cy = step.y * size.height;
          const active = activeAction?.id === step.id;
          const stroke = active ? tokens.accent : tokens.accentStroke;

          return (
            <React.Fragment key={step.id}>
              {step.type === 'swipe' && step.endX != null && step.endY != null ? (
                <>
                  <Line
                    x1={cx}
                    y1={cy}
                    x2={step.endX * size.width}
                    y2={step.endY * size.height}
                    stroke={stroke}
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                  />
                  <Circle
                    cx={step.endX * size.width}
                    cy={step.endY * size.height}
                    r={5}
                    fill={stroke}
                  />
                </>
              ) : null}
              <Circle
                cx={cx}
                cy={cy}
                r={active ? 15 : 12}
                fill={active ? tokens.accent : tokens.accentTint}
                stroke={stroke}
                strokeWidth={2}
              />
              <SvgText
                x={cx}
                y={cy + 4}
                fill={active ? tokens.onAccent : tokens.ink}
                fontSize={10}
                fontWeight="700"
                textAnchor="middle"
              >
                {i + 1}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.cursor,
          cursorStyle,
          { borderColor: tokens.accent, backgroundColor: tokens.accentTint },
        ]}
      >
        <View style={[styles.cursorCore, { backgroundColor: tokens.accent }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  cursor: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 40,
    height: 40,
    borderRadius: 9999,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cursorCore: {
    width: 12,
    height: 12,
    borderRadius: 9999,
  },
});
