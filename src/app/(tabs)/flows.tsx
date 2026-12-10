import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import {
  Copy,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FlowCard } from '@/components/flows/FlowCard';
import { EdgeFadeShadows } from '@/components/layout/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/components/layout/FloatingHeader';
import { useFloatingFooterOffset } from '@/components/navigation/FloatingTabBar';
import { ConfirmDeleteSheet } from '@/components/sheets/ConfirmDeleteSheet';
import { DetachedBottomSheet } from '@/components/sheets/DetachedBottomSheet';
import { PermissionsSheet } from '@/components/sheets/PermissionsSheet';
import { PlaybackConfigSheet } from '@/components/sheets/PlaybackConfigSheet';
import { Chip } from '@/components/ui/Chip';
import { PillButton } from '@/components/ui/PillButton';
import { ViewSwitcher } from '@/components/ui/ViewSwitcher';
import { CATEGORY_META, useDesignTokens } from '@/constants/theme';
import { automationEngine } from '@/services/automationEngine';
import { useFlowStore } from '@/store/useFlowStore';
import { useRecorderStore } from '@/store/useRecorderStore';
import type { AutomationFlow, FlowCategory } from '@/types/flow';

type FilterCategory = 'all' | 'favorites' | FlowCategory;

const FILTER_CHIPS: { id: FilterCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'social', label: CATEGORY_META.social.label },
  { id: 'productivity', label: CATEGORY_META.productivity.label },
  { id: 'gaming', label: CATEGORY_META.gaming.label },
  { id: 'system', label: CATEGORY_META.system.label },
  { id: 'custom', label: CATEGORY_META.custom.label },
];

export default function FlowsLibraryScreen() {
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();

  const flows = useFlowStore((s) => s.flows);
  const deleteFlow = useFlowStore((s) => s.deleteFlow);
  const duplicateFlow = useFlowStore((s) => s.duplicateFlow);
  const toggleFavorite = useFlowStore((s) => s.toggleFavorite);
  const updateFlow = useFlowStore((s) => s.updateFlow);
  const playback = useRecorderStore((s) => s.playback);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FilterCategory>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [selectedFlow, setSelectedFlow] = useState<AutomationFlow | null>(null);

  const actionsSheetRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);
  const playbackSheetRef = useRef<BottomSheetModal>(null);
  const permissionsSheetRef = useRef<BottomSheetModal>(null);

  const filteredFlows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return flows.filter((flow) => {
      if (category === 'favorites' && !flow.isFavorite) return false;
      if (
        category !== 'all' &&
        category !== 'favorites' &&
        flow.category !== category
      ) {
        return false;
      }
      if (!q) return true;
      return (
        flow.name.toLowerCase().includes(q) ||
        flow.targetAppName.toLowerCase().includes(q) ||
        (flow.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [flows, category, query]);

  const handlePlayPress = (flow: AutomationFlow) => {
    if (playback.flowId === flow.id && playback.status !== 'idle') {
      void automationEngine.stopPlayback();
      return;
    }
    router.push({
      pathname: '/flow/[id]',
      params: { id: flow.id, autoplay: '1' },
    });
  };

  const openFlowMenu = (flow: AutomationFlow) => {
    setSelectedFlow(flow);
    actionsSheetRef.current?.present();
  };

  const listHeader = (
    <View className="mb-3">
      {/* Search Bar (design.md 6.8) */}
      <View className="h-12 rounded-[12px] bg-card border border-border-subtle px-3.5 flex-row items-center gap-2.5 mb-3">
        <Search size={17} color={tokens.inkMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search flows or apps…"
          placeholderTextColor={tokens.inkMuted}
          selectionColor={tokens.accentStroke}
          className="flex-1 text-[14px] font-sans text-ink"
        />
        {query.length > 0 ? (
          <Pressable
            accessibilityLabel="Clear search"
            onPress={() => setQuery('')}
            hitSlop={8}
          >
            <X size={16} color={tokens.inkMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* Category Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
        className="mb-3.5 -mx-4 px-4"
      >
        {FILTER_CHIPS.map((chip) => (
          <Chip
            key={chip.id}
            label={chip.label}
            selected={category === chip.id}
            onPress={() => setCategory(chip.id)}
          />
        ))}
      </ScrollView>

      {/* Count + List/Grid Switcher Toolbar (design.md 6.7) */}
      <View className="flex-row items-center justify-between px-0.5">
        <Text className="text-[13px] font-semibold text-ink-secondary">
          <Text className="font-bold-italic text-ink">
            {filteredFlows.length}
          </Text>{' '}
          {filteredFlows.length === 1 ? 'Flow' : 'Flows'}
        </Text>
        <ViewSwitcher mode={viewMode} onChange={setViewMode} />
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-canvas">
      <FlashList
        key={viewMode}
        data={filteredFlows}
        numColumns={viewMode === 'grid' ? 2 : 1}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: bottomOffset + 64,
          paddingHorizontal: viewMode === 'grid' ? 10 : 16,
        }}
        ListHeaderComponent={
          <View className={viewMode === 'grid' ? 'px-1.5' : ''}>
            {listHeader}
          </View>
        }
        renderItem={({ item }) => (
          <FlowCard
            flow={item}
            layout={viewMode}
            isPlaying={playback.flowId === item.id && playback.status !== 'idle'}
            onPress={() =>
              router.push({ pathname: '/flow/[id]', params: { id: item.id } })
            }
            onPlayPress={() => handlePlayPress(item)}
            onMorePress={() => openFlowMenu(item)}
          />
        )}
        ListEmptyComponent={
          <View className="bg-card border border-border-subtle rounded-[20px] p-6 items-center mt-4 mx-1.5">
            <Text className="text-[16px] font-semibold text-ink">
              No matching flows
            </Text>
            <Text className="text-[13px] font-sans text-ink-secondary text-center mt-1 mb-5">
              Record your first touch sequence or clear your active filter.
            </Text>
            <PillButton
              label="Record New Flow"
              variant="primary"
              fullWidth={false}
              compact
              leftIcon={<Plus size={16} color={tokens.onAccent} />}
              onPress={() => router.push('/recorder')}
            />
          </View>
        }
      />

      {/* Floating Action Button (design.md 6.6) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Record new gesture flow"
        onPress={() => router.push('/recorder')}
        style={[
          styles.fab,
          {
            bottom: bottomOffset - 6,
            backgroundColor: tokens.accent,
            shadowColor: tokens.isDark ? tokens.accent : '#000000',
          },
        ]}
        className="w-14 h-14 rounded-full items-center justify-center active:opacity-85"
      >
        <Plus size={24} color={tokens.onAccent} strokeWidth={2.6} />
      </Pressable>

      <EdgeFadeShadows />
      <FloatingHeader
        variant="dashboard"
        title="Flows"
        subtitle="Saved Macros"
        onPermissionsPress={() => permissionsSheetRef.current?.present()}
      />

      {/* Quick Flow Actions Floating Detached Sheet */}
      <DetachedBottomSheet sheetRef={actionsSheetRef}>
        {selectedFlow ? (
          <View className="gap-2.5">
            <View className="mb-2">
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
                {selectedFlow.targetAppName}
              </Text>
              <Text className="text-[18px] font-semibold text-ink mt-0.5">
                {selectedFlow.name}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                actionsSheetRef.current?.dismiss();
                playbackSheetRef.current?.present();
              }}
              className="flex-row items-center gap-3 p-3.5 rounded-[14px] bg-card border border-border-subtle active:opacity-80"
            >
              <SlidersHorizontal size={18} color={tokens.accentInk} />
              <Text className="text-[14px] font-semibold text-ink">
                Run with Custom Speed & Loops
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                actionsSheetRef.current?.dismiss();
                handlePlayPress(selectedFlow);
              }}
              className="flex-row items-center gap-3 p-3.5 rounded-[14px] bg-card border border-border-subtle active:opacity-80"
            >
              <Play size={18} color={tokens.info} />
              <Text className="text-[14px] font-semibold text-ink">
                Instant Replay
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                toggleFavorite(selectedFlow.id);
                actionsSheetRef.current?.dismiss();
              }}
              className="flex-row items-center gap-3 p-3.5 rounded-[14px] bg-card border border-border-subtle active:opacity-80"
            >
              <Star
                size={18}
                color={tokens.warning}
                fill={selectedFlow.isFavorite ? tokens.warning : 'none'}
              />
              <Text className="text-[14px] font-semibold text-ink">
                {selectedFlow.isFavorite
                  ? 'Remove from Favorites'
                  : 'Add to Favorites'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                duplicateFlow(selectedFlow.id);
                actionsSheetRef.current?.dismiss();
              }}
              className="flex-row items-center gap-3 p-3.5 rounded-[14px] bg-card border border-border-subtle active:opacity-80"
            >
              <Copy size={18} color={tokens.inkSecondary} />
              <Text className="text-[14px] font-semibold text-ink">
                Duplicate Flow
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                actionsSheetRef.current?.dismiss();
                setTimeout(() => deleteSheetRef.current?.present(), 180);
              }}
              className="flex-row items-center gap-3 p-3.5 rounded-[14px] bg-danger-tint active:opacity-80"
            >
              <Trash2 size={18} color={tokens.danger} />
              <Text className="text-[14px] font-semibold text-danger">
                Delete Flow
              </Text>
            </Pressable>
          </View>
        ) : null}
      </DetachedBottomSheet>

      {selectedFlow ? (
        <>
          <PlaybackConfigSheet
            sheetRef={playbackSheetRef}
            flowName={selectedFlow.name}
            initialConfig={selectedFlow.playback}
            onStartPlayback={(config, mode) => {
              updateFlow(selectedFlow.id, { playback: config });
              void automationEngine.playFlow(selectedFlow, config, mode);
              if (mode === 'interactive_sandbox') {
                router.push({
                  pathname: '/flow/[id]',
                  params: { id: selectedFlow.id },
                });
              }
            }}
          />

          <ConfirmDeleteSheet
            sheetRef={deleteSheetRef}
            title="Delete flow?"
            description={`"${selectedFlow.name}" and its ${selectedFlow.actions.length} recorded actions will be permanently removed.`}
            confirmLabel="Delete Flow"
            onConfirm={() => {
              deleteFlow(selectedFlow.id);
              setSelectedFlow(null);
            }}
          />
        </>
      ) : null}

      <PermissionsSheet sheetRef={permissionsSheetRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  chipsRow: {
    gap: 8,
    paddingRight: 24,
  },
  fab: {
    position: 'absolute',
    right: 16,
    zIndex: 25,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 10,
  },
});
