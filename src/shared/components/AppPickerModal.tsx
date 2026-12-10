import { FlashList } from '@shopify/flash-list';
import { Check, Search, Smartphone, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  TapFlowAccessibility,
  type InstalledAppInfo,
} from '@modules/tapflow-accessibility';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';

const FALLBACK_APPS: InstalledAppInfo[] = [
  { appName: 'WhatsApp', packageName: 'com.whatsapp' },
  { appName: 'Instagram', packageName: 'com.instagram.android' },
  { appName: 'YouTube', packageName: 'com.google.android.youtube' },
  { appName: 'Spotify', packageName: 'com.spotify.music' },
  { appName: 'TikTok', packageName: 'com.zhiliaoapp.musically' },
  { appName: 'Telegram', packageName: 'org.telegram.messenger' },
  { appName: 'Chrome', packageName: 'com.android.chrome' },
  { appName: 'X', packageName: 'com.twitter.android' },
  { appName: 'Settings', packageName: 'com.android.settings' },
];

interface AppPickerModalProps {
  visible: boolean;
  selectedPackageName?: string;
  onSelect: (app: InstalledAppInfo) => void;
  onClose: () => void;
}

export function AppPickerModal({
  visible,
  selectedPackageName,
  onSelect,
  onClose,
}: AppPickerModalProps) {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const topOffset = useFloatingHeaderOffset();

  const [apps, setApps] = useState<InstalledAppInfo[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let active = true;

    const loadApps = async () => {
      try {
        const installed = await TapFlowAccessibility.getInstalledApps();
        if (!active) return;
        const list = installed.length > 0 ? installed : FALLBACK_APPS;
        setApps(
          [...list].sort((a, b) => a.appName.localeCompare(b.appName))
        );
      } catch {
        if (active) setApps(FALLBACK_APPS);
      } finally {
        if (active) setLoaded(true);
      }
    };

    void loadApps();
    return () => {
      active = false;
    };
  }, [visible]);

  const handleClose = () => {
    setQuery('');
    setSearchFocused(false);
    onClose();
  };

  const loading = visible && !loaded;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (app) =>
        app.appName.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q)
    );
  }, [apps, query]);

  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <GestureHandlerRootView
        style={[styles.root, { backgroundColor: tokens.canvas }]}
      >
        <SafeAreaProvider>
          <View className="flex-1 bg-canvas">
            {loading ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator color={tokens.accent} />
              </View>
            ) : (
              <FlashList
                data={filtered}
                keyExtractor={(item) => item.packageName}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingTop: topOffset,
                  paddingHorizontal: 16,
                  paddingBottom: Math.max(insets.bottom, 16) + 110,
                }}
                ListHeaderComponent={
                  <View
                    style={{
                      borderWidth: 1.5,
                      borderColor: searchFocused
                        ? tokens.accentStroke
                        : 'transparent',
                    }}
                    className={`${rowDir} items-center gap-2.5 bg-card rounded-full px-4 h-12 mb-3`}
                  >
                    <Search
                      size={17}
                      color={searchFocused ? tokens.accentInk : tokens.inkMuted}
                    />
                    <TextInput
                      value={query}
                      onChangeText={setQuery}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setSearchFocused(false)}
                      placeholder={t('recorder.searchApps')}
                      placeholderTextColor={tokens.inkMuted}
                      textAlign={isRTL ? 'right' : 'left'}
                      autoCorrect={false}
                      className="flex-1 text-[14px] font-sans text-ink h-full"
                    />
                    {query.length > 0 ? (
                      <ScalePressable
                        onPress={() => setQuery('')}
                        hitSlop={8}
                        scaleTo={0.9}
                        className="w-7 h-7 rounded-full bg-well items-center justify-center"
                      >
                        <X size={14} color={tokens.inkSecondary} />
                      </ScalePressable>
                    ) : null}
                  </View>
                }
                ListEmptyComponent={
                  <View className="items-center py-12">
                    <Text className="text-[14px] font-sans text-ink-muted">
                      {t('recorder.noAppsFound')}
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const selected = item.packageName === selectedPackageName;
                  return (
                    <ScalePressable
                      scaleTo={0.98}
                      onPress={() => {
                        onSelect(item);
                        handleClose();
                      }}
                      className={`${rowDir} items-center gap-3.5 rounded-[18px] px-3.5 py-3 mb-2 ${
                        selected ? 'bg-accent-tint' : 'bg-card'
                      }`}
                    >
                      {item.iconUri ? (
                        <Image
                          source={{ uri: item.iconUri }}
                          className="w-10 h-10 rounded-[12px]"
                          resizeMode="cover"
                        />
                      ) : (
                        <View
                          className={`w-10 h-10 rounded-[12px] items-center justify-center ${
                            selected ? 'bg-accent' : 'bg-well'
                          }`}
                        >
                          <Smartphone
                            size={18}
                            color={selected ? tokens.onAccent : tokens.ink}
                          />
                        </View>
                      )}

                      <View className="flex-1">
                        <Text
                          numberOfLines={1}
                          className={`text-[15px] font-bold text-ink ${textAlign}`}
                        >
                          {item.appName}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className={`text-[11px] font-sans text-ink-muted mt-0.5 ${textAlign}`}
                        >
                          {item.packageName}
                        </Text>
                      </View>

                      {selected ? (
                        <Check
                          size={18}
                          color={tokens.accentInk}
                          strokeWidth={2.6}
                        />
                      ) : null}
                    </ScalePressable>
                  );
                }}
              />
            )}

            <EdgeFadeShadows />

            <FloatingHeader
              title={t('recorder.chooseApp')}
              leftAction="close"
              onLeftPress={handleClose}
            />
          </View>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
