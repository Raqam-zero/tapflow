import * as Haptics from 'expo-haptics';
import { Clock, CornerUpLeft, Fingerprint, Home } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { FlowAction } from '@/shared/types/flow';
import { createActionId, getNowMs } from '@/shared/utils/formatters';

interface TouchCapturePadProps {
  actions: FlowAction[];
  isRecording: boolean;
  onCapture: (action: FlowAction) => void;
  onSystemStep: (type: 'back' | 'home' | 'wait', label: string) => void;
  height?: number;
}

export function TouchCapturePad({
  actions,
  isRecording,
  onCapture,
  onSystemStep,
  height = 210,
}: TouchCapturePadProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const [size, setSize] = useState({ width: 320, height });
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';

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
    let label = `${t('actions.tap')} (${Math.round(x * 100)}%, ${Math.round(y * 100)}%)`;

    if (dist >= 22) {
      type = 'swipe';
      label = t('actions.swipe');
    } else if (durationMs >= 450) {
      type = 'long_press';
      label = `${t('actions.long_press')} (${Math.round(x * 100)}%, ${Math.round(y * 100)}%)`;
    } else {
      const prevTap = lastTapRef.current;
      if (
        prevTap &&
        now - prevTap.time < 320 &&
        Math.hypot(prevTap.x - x, prevTap.y - y) < 0.12
      ) {
        type = 'double_tap';
        label = t('actions.double_tap');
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
      className={`rounded-[24px] overflow-hidden bg-card ${
        isRecording ? 'border border-accent-stroke' : ''
      }`}
    >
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
      >
        <View pointerEvents="none" className="flex-1 items-center justify-center px-6 gap-2.5">
          {visualSteps.length === 0 ? (
            <>
              <Fingerprint
                size={32}
                color={isRecording ? tokens.accentInk : tokens.inkMuted}
                strokeWidth={1.7}
              />
              <Text className="text-[13px] font-sans text-ink-muted text-center">
                {isRecording
                  ? t('recorder.padHintRecording')
                  : t('recorder.padHintIdle')}
              </Text>
            </>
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
                      r={5}
                      fill={tokens.accentStroke}
                    />
                  </>
                ) : null}
                <Circle
                  cx={cx}
                  cy={cy}
                  r={12}
                  fill={tokens.accent}
                />
                <SvgText
                  x={cx}
                  y={cy + 4}
                  fill={tokens.onAccent}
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

      {/* Compact ghost quick-actions bar integrated into the bottom of the pad */}
      <View
        className={`${rowDir} items-center justify-around py-2.5 px-3 bg-well/60 ${
          !isRecording ? 'opacity-40' : ''
        }`}
      >
        <ScalePressable
          disabled={!isRecording}
          scaleTo={0.93}
          onPress={() => onSystemStep('back', t('actions.back'))}
          className={`${rowDir} items-center gap-1.5 px-3 py-1.5 rounded-full`}
        >
          <CornerUpLeft size={14} color={tokens.ink} />
          <Text className="text-[12px] font-semibold text-ink">
            {t('recorder.back')}
          </Text>
        </ScalePressable>

        <ScalePressable
          disabled={!isRecording}
          scaleTo={0.93}
          onPress={() => onSystemStep('home', t('actions.home'))}
          className={`${rowDir} items-center gap-1.5 px-3 py-1.5 rounded-full`}
        >
          <Home size={14} color={tokens.ink} />
          <Text className="text-[12px] font-semibold text-ink">
            {t('recorder.home')}
          </Text>
        </ScalePressable>

        <ScalePressable
          disabled={!isRecording}
          scaleTo={0.93}
          onPress={() => onSystemStep('wait', `${t('actions.wait')} 1s`)}
          className={`${rowDir} items-center gap-1.5 px-3 py-1.5 rounded-full`}
        >
          <Clock size={14} color={tokens.accentInk} />
          <Text className="text-[12px] font-semibold text-ink">
            {t('recorder.delay1s')}
          </Text>
        </ScalePressable>
      </View>
    </View>
  );
}
