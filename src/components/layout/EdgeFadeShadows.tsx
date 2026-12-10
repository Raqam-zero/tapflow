import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignTokens } from '@/constants/theme';

interface EdgeFadeShadowsProps {
  topHeight?: number;
  bottomHeight?: number;
  showTop?: boolean;
  showBottom?: boolean;
}

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Top and bottom viewport fade shadows ("edge vignette masks") so scrollable
 * content glides cleanly underneath the floating header and floating tab bar.
 */
export function EdgeFadeShadows({
  topHeight = 112,
  bottomHeight = 136,
  showTop = true,
  showBottom = true,
}: EdgeFadeShadowsProps) {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();

  const solid = hexWithAlpha(tokens.canvas, 0.98);
  const mid = hexWithAlpha(tokens.canvas, 0.72);
  const soft = hexWithAlpha(tokens.canvas, 0.28);
  const clear = hexWithAlpha(tokens.canvas, 0);

  return (
    <>
      {showTop && (
        <LinearGradient
          pointerEvents="none"
          colors={[solid, mid, soft, clear]}
          locations={[0, 0.45, 0.76, 1]}
          style={[
            styles.topFade,
            { height: topHeight + insets.top },
          ]}
        />
      )}

      {showBottom && (
        <LinearGradient
          pointerEvents="none"
          colors={[clear, soft, mid, solid]}
          locations={[0, 0.25, 0.62, 1]}
          style={[
            styles.bottomFade,
            { height: bottomHeight + insets.bottom },
          ]}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  topFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 15,
  },
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 15,
  },
});
