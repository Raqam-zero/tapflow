import * as Haptics from 'expo-haptics';
import React, { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { useDesignTokens } from '@/shared/constants/theme';
import type { FlowAction } from '@/shared/types/flow';
import { createActionId, getNowMs } from '@/shared/utils/formatters';

interface TouchCapturePadProps {
  actions: FlowAction[];
  isRecording: boolean;
  onCapture: (action: FlowAction) => void;
  height?: number;
}

export function TouchCapturePad({
  actions,
  isRecording,
  onCapture,
  height = 300,
}: TouchCapturePadProps) {
  const tokens = useDesignTokens();
  const [size, setSize] = useState({ width: 320, height });

  const lastActionAtRef = useRef<number>(0);
  const lastTapRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const handleTouchStart = (evt: GestureResponderEvent) => {
    if (!isRecording) return;
    touchStartRef.current = {
      x: evt.nativeEvent.locationX,
      y: evt.nativeEvent.locationY,
      time: getNowMs(),
    };
  };

  // Classifies touch release into tap, double_tap, long_press, or directional swipe.
  const handleTouchEnd = (evt: GestureResponderEvent) => {
    if (!isRecording || !touchStartRef.current) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;

    const now = getNowMs();
    const durationMs = Math.max(60, now - start.time);
    const prevTime = lastActionAtRef.current || now - 350;
    const delayMs = Math.min(8000, Math.max(120, now - prevTime));
    lastActionAtRef.current = now;

    const safeW = Math.max(1, size.width);
    const safeH = Math.max(1, size.height);
    const endPx = evt.nativeEvent.locationX;
    const endPy = evt.nativeEvent.locationY;
    const dx = endPx - start.x;
    const dy = endPy - start.y;
    const dist = Math.hypot(dx, dy);

    const x = Math.max(0.04, Math.min(0.96, start.x / safeW));
    const y = Math.max(0.04, Math.min(0.96, start.y / safeH));
    const endX = Math.max(0.04, Math.min(0.96, endPx / safeW));
    const endY = Math.max(0.04, Math.min(0.96, endPy / safeH));

    let type: FlowAction['type'] = 'tap';
    let label = `Tap (${Math.round(x * 100)}%, ${Math.round(y * 100)}%)`;

    if (dist >= 22) {
      type = 'swipe';
      const vertical = Math.abs(dy) >= Math.abs(dx);
      label = vertical
        ? dy < 0
          ? 'Swipe Up'
          : 'Swipe Down'
        : dx < 0
          ? 'Swipe Left'
          : 'Swipe Right';
    } else if (durationMs >= 450) {
      type = 'long_press';
      label = `Hold (${Math.round(x * 100)}%, ${Math.round(y * 100)}%)`;
    } else {
      const prevTap = lastTapRef.current;
      if (
        prevTap &&
        now - prevTap.time < 320 &&
        Math.hypot(prevTap.x - x, prevTap.y - y) < 0.12
      ) {
        type = 'double_tap';
        label = `Double Tap (${Math.round(x * 100)}%, ${Math.round(y * 100)}%)`;
        lastTapRef.current = null;
      } else {
        lastTapRef.current = { x, y, time: now };
      }
    }

    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    onCapture({
      id: createActionId('step'),
      type,
      timestamp: now,
      delayMs,
      durationMs,
      x: Number(x.toFixed(3)),
      y: Number(y.toFixed(3)),
      endX: type === 'swipe' ? Number(endX.toFixed(3)) : null,
      endY: type === 'swipe' ? Number(endY.toFixed(3)) : null,
      screenWidth: 1080,
      screenHeight: 2400,
      targetLabel: label,
    });
  };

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
      onStartShouldSetResponder={() => isRecording}
      onMoveShouldSetResponder={() => isRecording}
      onResponderGrant={handleTouchStart}
      onResponderRelease={handleTouchEnd}
      style={{ height }}
      className={`rounded-[24px] overflow-hidden bg-card border ${
        isRecording ? 'border-accent-stroke' : 'border-border-subtle'
      }`}
    >
      <View
        pointerEvents="none"
        className="flex-1 items-center justify-center px-6"
      >
        {visualSteps.length === 0 ? (
          <Text className="text-[13px] font-sans text-ink-muted text-center">
            {isRecording
              ? 'Tap, hold, double-tap, or swipe anywhere inside this pad'
              : 'Press Start Recording below to capture touch coordinates'}
          </Text>
        ) : null}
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
          return (
            <React.Fragment key={step.id}>
              {step.type === 'swipe' && step.endX != null && step.endY != null ? (
                <>
                  <Line
                    x1={cx}
                    y1={cy}
                    x2={step.endX * size.width}
                    y2={step.endY * size.height}
                    stroke={tokens.accentStroke}
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                  />
                  <Circle
                    cx={step.endX * size.width}
                    cy={step.endY * size.height}
                    r={6}
                    fill={tokens.accentStroke}
                  />
                </>
              ) : null}
              <Circle
                cx={cx}
                cy={cy}
                r={13}
                fill={tokens.accentTint}
                stroke={tokens.accentStroke}
                strokeWidth={2}
              />
              <SvgText
                x={cx}
                y={cy + 4}
                fill={tokens.ink}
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
    </View>
  );
}
