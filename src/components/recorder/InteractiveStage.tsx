import * as Haptics from 'expo-haptics';
import {
  Bell,
  Heart,
  MessageCircle,
  Play,
  Search,
  Send,
  Settings2,
  Shuffle,
  Sparkles,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { useDesignTokens } from '@/constants/theme';
import type { FlowAction, SandboxAppTarget } from '@/types/flow';
import { createActionId, getNowMs } from '@/utils/formatters';

interface InteractiveStageProps {
  activeApp: SandboxAppTarget;
  actions: FlowAction[];
  isRecording: boolean;
  isPlaying: boolean;
  activePlaybackAction?: FlowAction | null;
  onCaptureAction?: (action: FlowAction) => void;
  height?: number;
}

function classifyRegionLabel(x: number, y: number, appName: string): string {
  if (y < 0.22) return `${appName} Top Bar`;
  if (y > 0.78) return `${appName} Bottom Action`;
  if (x < 0.35) return `${appName} Left Control`;
  if (x > 0.65) return `${appName} Right Control`;
  return `${appName} Center Card`;
}

export function InteractiveStage({
  activeApp,
  actions,
  isRecording,
  isPlaying,
  activePlaybackAction,
  onCaptureAction,
  height = 310,
}: InteractiveStageProps) {
  const tokens = useDesignTokens();
  const [stageSize, setStageSize] = useState({ width: 320, height });

  const lastActionTimeRef = useRef<number>(0);
  const lastTapRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const touchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
  } | null>(null);

  // Animated replay cursor
  const cursorX = useSharedValue(160);
  const cursorY = useSharedValue(height / 2);
  const cursorOpacity = useSharedValue(0);
  const rippleScale = useSharedValue(0.6);

  useEffect(() => {
    if (!isPlaying || !activePlaybackAction) {
      cursorOpacity.set(withTiming(0, { duration: 180 }));
      return;
    }

    const startPx = activePlaybackAction.x * stageSize.width;
    const startPy = activePlaybackAction.y * stageSize.height;

    cursorOpacity.set(withTiming(1, { duration: 120 }));
    cursorX.set(
      withTiming(startPx, {
        duration: 180,
        easing: Easing.out(Easing.cubic),
      })
    );
    cursorY.set(
      withTiming(startPy, {
        duration: 180,
        easing: Easing.out(Easing.cubic),
      })
    );

    if (
      activePlaybackAction.type === 'swipe' &&
      activePlaybackAction.endX != null &&
      activePlaybackAction.endY != null
    ) {
      const endPx = activePlaybackAction.endX * stageSize.width;
      const endPy = activePlaybackAction.endY * stageSize.height;
      const moveDur = Math.max(
        240,
        Math.min(700, activePlaybackAction.durationMs)
      );
      cursorX.set(
        withSequence(
          withTiming(startPx, { duration: 110 }),
          withTiming(endPx, {
            duration: moveDur,
            easing: Easing.inOut(Easing.cubic),
          })
        )
      );
      cursorY.set(
        withSequence(
          withTiming(startPy, { duration: 110 }),
          withTiming(endPy, {
            duration: moveDur,
            easing: Easing.inOut(Easing.cubic),
          })
        )
      );
    }

    rippleScale.set(
      withSequence(
        withTiming(0.6, { duration: 10 }),
        withTiming(1.55, { duration: 260, easing: Easing.out(Easing.quad) }),
        withTiming(0.85, { duration: 180 })
      )
    );
  }, [
    activePlaybackAction,
    isPlaying,
    stageSize.width,
    stageSize.height,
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

  const handleTouchStart = (evt: GestureResponderEvent) => {
    if (!isRecording) return;
    const { locationX, locationY } = evt.nativeEvent;
    touchStartRef.current = {
      x: locationX,
      y: locationY,
      time: getNowMs(),
    };
  };

  const handleTouchEnd = (evt: GestureResponderEvent) => {
    if (!isRecording || !touchStartRef.current) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;

    const now = getNowMs();
    const durationMs = Math.max(60, now - start.time);
    const prevTime = lastActionTimeRef.current || now - 350;
    const delayMs = Math.min(8000, Math.max(120, now - prevTime));
    lastActionTimeRef.current = now;

    const safeW = Math.max(1, stageSize.width);
    const safeH = Math.max(1, stageSize.height);

    const endPx = evt.nativeEvent.locationX;
    const endPy = evt.nativeEvent.locationY;
    const dx = endPx - start.x;
    const dy = endPy - start.y;
    const dist = Math.hypot(dx, dy);

    const normX = Math.max(0.04, Math.min(0.96, start.x / safeW));
    const normY = Math.max(0.04, Math.min(0.96, start.y / safeH));
    const normEndX = Math.max(0.04, Math.min(0.96, endPx / safeW));
    const normEndY = Math.max(0.04, Math.min(0.96, endPy / safeH));

    let type: FlowAction['type'] = 'tap';
    let label = classifyRegionLabel(normX, normY, activeApp.appName);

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
      label = `Hold · ${classifyRegionLabel(normX, normY, activeApp.appName)}`;
    } else {
      const prevTap = lastTapRef.current;
      if (
        prevTap &&
        now - prevTap.time < 320 &&
        Math.hypot(prevTap.x - normX, prevTap.y - normY) < 0.12
      ) {
        type = 'double_tap';
        label = `Double Tap · ${activeApp.appName}`;
        lastTapRef.current = null;
      } else {
        lastTapRef.current = { x: normX, y: normY, time: now };
      }
    }

    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const captured: FlowAction = {
      id: createActionId('act'),
      type,
      timestamp: now,
      delayMs,
      durationMs,
      x: Number(normX.toFixed(3)),
      y: Number(normY.toFixed(3)),
      endX: type === 'swipe' ? Number(normEndX.toFixed(3)) : null,
      endY: type === 'swipe' ? Number(normEndY.toFixed(3)) : null,
      screenWidth: 1080,
      screenHeight: 2400,
      packageName: activeApp.packageName,
      appName: activeApp.appName,
      targetLabel: label,
    };

    onCaptureAction?.(captured);
  };

  const gestureSteps = actions.filter(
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
        if (width > 0 && h > 0) {
          setStageSize({ width, height: h });
        }
      }}
      onStartShouldSetResponder={() => isRecording}
      onMoveShouldSetResponder={() => isRecording}
      onResponderGrant={handleTouchStart}
      onResponderRelease={handleTouchEnd}
      style={{ height }}
      className={`rounded-[22px] overflow-hidden border bg-card-outlined ${
        isRecording
          ? 'border-danger'
          : isPlaying
            ? 'border-accent-stroke'
            : 'border-border-strong'
      }`}
    >
      {/* Simulated App Surface Chrome */}
      <View pointerEvents="none" className="flex-1 p-3.5 justify-between">
        <View className="flex-row items-center justify-between pb-2.5 border-b border-border-subtle">
          <View className="flex-row items-center gap-2">
            <View
              className="w-7 h-7 rounded-full items-center justify-center"
              style={{ backgroundColor: activeApp.accentColor }}
            >
              <Text className="text-[11px] font-bold text-black">
                {activeApp.shortCode}
              </Text>
            </View>
            <View>
              <Text className="text-[13px] font-semibold text-ink">
                {activeApp.appName}
              </Text>
              <Text className="text-[10px] font-sans text-ink-muted">
                {activeApp.packageName}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-2">
            <View className="w-7 h-7 rounded-full bg-well items-center justify-center">
              <Search size={13} color={tokens.inkMuted} />
            </View>
            <View className="w-7 h-7 rounded-full bg-well items-center justify-center">
              <Bell size={13} color={tokens.inkMuted} />
            </View>
          </View>
        </View>

        <View className="flex-1 justify-center gap-2.5 my-2">
          <View className="flex-row gap-2.5">
            <View className="flex-1 rounded-[14px] bg-card border border-border-subtle p-3">
              <View className="flex-row items-center justify-between mb-2">
                <Sparkles size={14} color={activeApp.accentColor} />
                <Text className="text-[10px] font-semibold text-ink-muted">
                  QUICK
                </Text>
              </View>
              <Text className="text-[12px] font-semibold text-ink">
                Primary Card
              </Text>
              <Text className="text-[10px] font-sans text-ink-muted mt-0.5">
                Tap or long-press here
              </Text>
            </View>

            <View className="flex-1 rounded-[14px] bg-card border border-border-subtle p-3">
              <View className="flex-row items-center justify-between mb-2">
                <Shuffle size={14} color={tokens.accentInk} />
                <Text className="text-[10px] font-semibold text-ink-muted">
                  ACTION
                </Text>
              </View>
              <Text className="text-[12px] font-semibold text-ink">
                Secondary Tile
              </Text>
              <Text className="text-[10px] font-sans text-ink-muted mt-0.5">
                Swipe across to scroll
              </Text>
            </View>
          </View>

          <View className="rounded-[14px] bg-card border border-border-subtle p-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              <View className="w-8 h-8 rounded-full bg-well items-center justify-center">
                <Play size={14} color={tokens.accentInk} fill={tokens.accentInk} />
              </View>
              <View>
                <Text className="text-[12px] font-semibold text-ink">
                  {activeApp.tagline}
                </Text>
                <Text className="text-[10px] font-sans text-ink-muted">
                  {isRecording
                    ? 'Recording live taps, holds & swipes…'
                    : isPlaying
                      ? 'Replaying recorded gesture path…'
                      : 'Press Record to capture gestures here'}
                </Text>
              </View>
            </View>
            <Settings2 size={15} color={tokens.inkMuted} />
          </View>
        </View>

        <View className="flex-row items-center justify-around pt-2 border-t border-border-subtle">
          <View className="flex-row items-center gap-1">
            <Heart size={13} color={tokens.inkMuted} />
            <Text className="text-[11px] font-medium text-ink-muted">Like</Text>
          </View>
          <View className="flex-row items-center gap-1">
            <MessageCircle size={13} color={tokens.inkMuted} />
            <Text className="text-[11px] font-medium text-ink-muted">Reply</Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Send size={13} color={tokens.inkMuted} />
            <Text className="text-[11px] font-medium text-ink-muted">Confirm</Text>
          </View>
        </View>
      </View>

      {/* SVG Gesture Vector Overlay */}
      <Svg
        pointerEvents="none"
        width={stageSize.width}
        height={stageSize.height}
        style={StyleSheet.absoluteFill}
      >
        {gestureSteps.map((step, i) => {
          const cx = step.x * stageSize.width;
          const cy = step.y * stageSize.height;
          const isCurrent = activePlaybackAction?.id === step.id;
          const stroke = isCurrent ? tokens.accent : tokens.accentStroke;

          return (
            <React.Fragment key={step.id}>
              {step.type === 'swipe' && step.endX != null && step.endY != null ? (
                <>
                  <Line
                    x1={cx}
                    y1={cy}
                    x2={step.endX * stageSize.width}
                    y2={step.endY * stageSize.height}
                    stroke={stroke}
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                  />
                  <Circle
                    cx={step.endX * stageSize.width}
                    cy={step.endY * stageSize.height}
                    r={6}
                    fill={stroke}
                  />
                </>
              ) : null}

              <Circle
                cx={cx}
                cy={cy}
                r={isCurrent ? 16 : 12}
                fill={isCurrent ? tokens.accent : tokens.accentTint}
                stroke={stroke}
                strokeWidth={2}
              />
              <SvgText
                x={cx}
                y={cy + 4}
                fill={isCurrent ? tokens.onAccent : tokens.ink}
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

      {/* Animated Replay Touch Cursor */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.replayCursor,
          cursorStyle,
          {
            borderColor: tokens.accent,
            backgroundColor: tokens.accentTint,
          },
        ]}
      >
        <View
          style={[
            styles.replayCursorCore,
            { backgroundColor: tokens.accent },
          ]}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  replayCursor: {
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
  replayCursorCore: {
    width: 12,
    height: 12,
    borderRadius: 9999,
  },
});
