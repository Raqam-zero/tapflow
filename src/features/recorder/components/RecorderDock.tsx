import { Check, CircleDot, Pause, Play, Trash2 } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PillButton } from '@/shared/components/PillButton';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { EngineMode } from '@/shared/types/flow';

interface RecorderDockProps {
  recordingState: 'idle' | 'recording' | 'paused';
  mode: EngineMode;
  stepCount: number;
  onStart: () => void;
  onPauseResume: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RecorderDock({
  recordingState,
  mode,
  stepCount,
  onStart,
  onPauseResume,
  onConfirm,
  onCancel,
}: RecorderDockProps) {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dock, { bottom: Math.max(insets.bottom, 14) + 6 }]}
    >
      <View
        className={`rounded-full bg-floating border border-floating-border p-2 ${
          isRTL ? 'flex-row-reverse' : 'flex-row'
        } items-center gap-2`}
        style={tokens.isDark ? styles.darkShadow : styles.lightShadow}
      >
        {recordingState === 'idle' ? (
          <View className="flex-1">
            <PillButton
              label={
                mode === 'native_android'
                  ? t('recorder.launchHud')
                  : t('recorder.startRecording')
              }
              variant="primary"
              leftIcon={
                <CircleDot size={18} color={tokens.onAccent} strokeWidth={2.5} />
              }
              onPress={onStart}
            />
          </View>
        ) : (
          <>
            <ScalePressable
              accessibilityLabel={recordingState === 'paused' ? 'Resume' : 'Pause'}
              onPress={onPauseResume}
              scaleTo={0.92}
              className="w-12 h-12 rounded-full bg-well items-center justify-center"
            >
              {recordingState === 'paused' ? (
                <Play size={18} color={tokens.accentInk} fill={tokens.accentInk} />
              ) : (
                <Pause size={18} color={tokens.ink} />
              )}
            </ScalePressable>

            <View className="flex-1">
              <PillButton
                label={t('recorder.confirmSteps', { count: stepCount })}
                variant="primary"
                disabled={stepCount === 0}
                leftIcon={
                  <Check size={18} color={tokens.onAccent} strokeWidth={2.6} />
                }
                onPress={onConfirm}
              />
            </View>

            <ScalePressable
              accessibilityLabel="Discard recording"
              onPress={onCancel}
              scaleTo={0.92}
              className="w-12 h-12 rounded-full bg-danger-tint items-center justify-center"
            >
              <Trash2 size={18} color={tokens.danger} />
            </ScalePressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 30,
  },
  lightShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 10,
  },
  darkShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.55,
    shadowRadius: 22,
    elevation: 12,
  },
});
