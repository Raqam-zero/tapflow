import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
} from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import React, { useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignTokens } from '@/constants/theme';

interface DetachedBottomSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  children: React.ReactNode;
  scrollable?: boolean;
  maxDynamicContentSize?: number;
  onDismiss?: () => void;
}

/**
 * Floating Detached Bottom Sheet matching design.md 6.12:
 * 28px rounded corners on all 4 edges, 16px inset from sides & bottom,
 * 36x4px grab handle, elevated surface, and dimmed scrim backdrop.
 */
export function DetachedBottomSheet({
  sheetRef,
  children,
  scrollable = false,
  maxDynamicContentSize = 620,
  onDismiss,
}: DetachedBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={tokens.isDark ? 0.65 : 0.4}
        pressBehavior="close"
      />
    ),
    [tokens.isDark]
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      maxDynamicContentSize={maxDynamicContentSize}
      detached
      bottomInset={Math.max(insets.bottom, 16) + 8}
      style={styles.detachedContainer}
      backdropComponent={renderBackdrop}
      onDismiss={onDismiss}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      handleIndicatorStyle={{
        width: 36,
        height: 4,
        borderRadius: 9999,
        backgroundColor: tokens.borderHandle,
      }}
      backgroundStyle={[
        styles.sheetBackground,
        {
          backgroundColor: tokens.elevated,
          borderColor: tokens.borderSubtle,
        },
        !tokens.isDark && styles.lightShadow,
      ]}
    >
      {scrollable ? (
        <BottomSheetScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </BottomSheetScrollView>
      ) : (
        <BottomSheetView style={styles.content}>{children}</BottomSheetView>
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  detachedContainer: {
    marginHorizontal: 16,
  },
  sheetBackground: {
    borderRadius: 28,
    borderWidth: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  lightShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.14,
    shadowRadius: 40,
    elevation: 16,
  },
});
