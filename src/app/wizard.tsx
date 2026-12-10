import { router } from 'expo-router';
import {
  ArrowRight,
  Gamepad2,
  Gauge,
  MessageSquare,
  Repeat,
  Settings,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EdgeFadeShadows } from '@/components/layout/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/components/layout/FloatingHeader';
import { PillButton } from '@/components/ui/PillButton';
import { SelectableOptionCard } from '@/components/ui/SelectableOptionCard';
import { SANDBOX_APPS } from '@/constants/seedData';
import { useDesignTokens } from '@/constants/theme';
import type { FlowCategory } from '@/types/flow';

const TOTAL_STEPS = 3;

const CATEGORY_OPTIONS: {
  id: FlowCategory;
  group: 'Popular' | 'Utility';
  title: string;
  subtitle: string;
}[] = [
  {
    id: 'social',
    group: 'Popular',
    title: 'Social & Feed Loops',
    subtitle: 'Best fit: Scroll feeds, open chats, send quick actions',
  },
  {
    id: 'productivity',
    group: 'Popular',
    title: 'Daily Routines',
    subtitle: 'Best fit: Morning apps, playlists, notes & checklists',
  },
  {
    id: 'gaming',
    group: 'Utility',
    title: 'Game Auto-Tapper',
    subtitle: 'Best fit: Claim daily rewards, chests & repetitive taps',
  },
  {
    id: 'system',
    group: 'Utility',
    title: 'Device Quick Toggles',
    subtitle: 'Best fit: Hotspot, settings paths & system menus',
  },
];

const PACE_OPTIONS = [
  {
    id: 'natural',
    title: 'Natural Timing (1.0×)',
    subtitle: 'Replays gestures with your exact recorded rhythm',
    speed: 1,
    repeat: 1,
  },
  {
    id: 'snappy',
    title: 'Snappy Boost (1.5×)',
    subtitle: 'Faster execution while keeping app transitions reliable',
    speed: 1.5,
    repeat: 1,
  },
  {
    id: 'turbo',
    title: 'Turbo Loop (2.0× · 3 Cycles)',
    subtitle: 'High-speed macro looping for repetitive tasks',
    speed: 2,
    repeat: 3,
  },
];

/**
 * Guided Flow Setup Wizard matching design.md 6.5 & 6.11:
 * Floating header with dot-pill stepper, selectable outlined/solid-lime cards,
 * and sticky Electric Lime Next CTA.
 */
export default function FlowWizardScreen() {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();

  const [step, setStep] = useState(0);
  const [selectedCategory, setSelectedCategory] =
    useState<FlowCategory>('productivity');
  const [selectedAppId, setSelectedAppId] = useState<string>(SANDBOX_APPS[0].id);
  const [selectedPaceId, setSelectedPaceId] = useState<string>('natural');

  const handleBack = () => {
    if (step > 0) {
      setStep((s) => s - 1);
    } else {
      router.back();
    }
  };

  const handleNext = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
      return;
    }
    const pace =
      PACE_OPTIONS.find((p) => p.id === selectedPaceId) ?? PACE_OPTIONS[0];
    router.replace({
      pathname: '/recorder',
      params: {
        category: selectedCategory,
        appId: selectedAppId,
        speed: String(pace.speed),
        repeat: String(pace.repeat),
      },
    });
  };

  const renderCategoryIcon = (id: FlowCategory, selected: boolean) => {
    const color = selected ? tokens.onAccent : tokens.accentInk;
    switch (id) {
      case 'social':
        return <MessageSquare size={20} color={color} />;
      case 'productivity':
        return <Zap size={20} color={color} />;
      case 'gaming':
        return <Gamepad2 size={20} color={color} />;
      default:
        return <Settings size={20} color={color} />;
    }
  };

  const dotStepper = (
    <View className="flex-row items-center gap-1.5">
      {Array.from({ length: TOTAL_STEPS }).map((_, idx) => {
        const isCurrent = idx === step;
        const isCompleted = idx < step;
        return (
          <View
            key={idx}
            style={{
              width: isCurrent ? 22 : 6,
              height: 6,
              borderRadius: 9999,
              backgroundColor:
                isCurrent || isCompleted
                  ? tokens.accentStroke
                  : tokens.chartInactive,
            }}
          />
        );
      })}
    </View>
  );

  return (
    <View className="flex-1 bg-canvas-pure">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset + 8,
          paddingBottom: Math.max(insets.bottom, 16) + 108,
          paddingHorizontal: 16,
        }}
      >
        {step === 0 ? (
          <View className="gap-5">
            <View>
              <Text className="text-[26px] leading-[32px] font-bold text-ink tracking-tight">
                Which flow type are you building?
              </Text>
              <Text className="text-[14px] font-sans text-ink-secondary mt-1.5">
                Pick a focus so TapFlow presets timing and categories for you.
              </Text>
            </View>

            <View className="gap-2.5">
              <Text className="text-[13px] font-semibold text-ink-secondary">
                Popular
              </Text>
              {CATEGORY_OPTIONS.filter((o) => o.group === 'Popular').map(
                (opt) => (
                  <SelectableOptionCard
                    key={opt.id}
                    title={opt.title}
                    subtitle={opt.subtitle}
                    selected={selectedCategory === opt.id}
                    onPress={() => setSelectedCategory(opt.id)}
                    icon={(sel) => renderCategoryIcon(opt.id, sel)}
                  />
                )
              )}
            </View>

            <View className="gap-2.5">
              <Text className="text-[13px] font-semibold text-ink-secondary">
                Utility
              </Text>
              {CATEGORY_OPTIONS.filter((o) => o.group === 'Utility').map(
                (opt) => (
                  <SelectableOptionCard
                    key={opt.id}
                    title={opt.title}
                    subtitle={opt.subtitle}
                    selected={selectedCategory === opt.id}
                    onPress={() => setSelectedCategory(opt.id)}
                    icon={(sel) => renderCategoryIcon(opt.id, sel)}
                  />
                )
              )}
            </View>
          </View>
        ) : step === 1 ? (
          <View className="gap-5">
            <View>
              <Text className="text-[26px] leading-[32px] font-bold text-ink tracking-tight">
                Which app starts the sequence?
              </Text>
              <Text className="text-[14px] font-sans text-ink-secondary mt-1.5">
                You can still switch between multiple apps while recording.
              </Text>
            </View>

            <View className="gap-2.5">
              {SANDBOX_APPS.map((app) => (
                <SelectableOptionCard
                  key={app.id}
                  title={app.appName}
                  subtitle={`${app.tagline} · ${app.packageName}`}
                  selected={selectedAppId === app.id}
                  onPress={() => setSelectedAppId(app.id)}
                  icon={(sel) => (
                    <Smartphone
                      size={20}
                      color={sel ? tokens.onAccent : tokens.accentInk}
                    />
                  )}
                />
              ))}
            </View>
          </View>
        ) : (
          <View className="gap-5">
            <View>
              <Text className="text-[26px] leading-[32px] font-bold text-ink tracking-tight">
                Choose default replay speed
              </Text>
              <Text className="text-[14px] font-sans text-ink-secondary mt-1.5">
                Fine-tune loops or individual step delays anytime after saving.
              </Text>
            </View>

            <View className="gap-2.5">
              {PACE_OPTIONS.map((pace) => (
                <SelectableOptionCard
                  key={pace.id}
                  title={pace.title}
                  subtitle={pace.subtitle}
                  selected={selectedPaceId === pace.id}
                  onPress={() => setSelectedPaceId(pace.id)}
                  icon={(sel) =>
                    pace.repeat > 1 ? (
                      <Repeat
                        size={20}
                        color={sel ? tokens.onAccent : tokens.accentInk}
                      />
                    ) : pace.speed > 1 ? (
                      <Gauge
                        size={20}
                        color={sel ? tokens.onAccent : tokens.accentInk}
                      />
                    ) : (
                      <Sparkles
                        size={20}
                        color={sel ? tokens.onAccent : tokens.accentInk}
                      />
                    )
                  }
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      <EdgeFadeShadows bottomHeight={120} />

      <FloatingHeader
        variant="subscreen"
        leftIcon="back"
        onLeftPress={handleBack}
        centerSlot={dotStepper}
      />

      <View
        pointerEvents="box-none"
        style={[
          styles.stickyFooter,
          { bottom: Math.max(insets.bottom, 16) + 8 },
        ]}
      >
        <PillButton
          label={step < TOTAL_STEPS - 1 ? 'Next' : 'Launch Recorder'}
          variant="primary"
          rightIcon={<ArrowRight size={18} color={tokens.onAccent} />}
          onPress={handleNext}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stickyFooter: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 30,
  },
});
