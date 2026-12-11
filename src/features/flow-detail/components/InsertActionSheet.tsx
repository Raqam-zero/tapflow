import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import {
  Bell,
  Clock,
  CornerUpLeft,
  Crosshair,
  Fingerprint,
  Globe,
  Home,
  Hourglass,
  Keyboard,
  MousePointerClick,
  MoveRight,
  ScanSearch,
  Smartphone,
} from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { DetachedSheet } from '@/shared/components/DetachedSheet';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { ActionType } from '@/shared/types/flow';

interface InsertActionSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  onPickAction: (type: ActionType) => void;
}

const WIZARD_ACTIONS: { type: ActionType; needsApp?: boolean }[] = [
  { type: 'tap' },
  { type: 'double_tap' },
  { type: 'long_press' },
  { type: 'swipe' },
  { type: 'text_input' },
  { type: 'wait' },
  { type: 'app_launch', needsApp: true },
  { type: 'wait_app', needsApp: true },
  { type: 'click_element' },
  { type: 'wait_element' },
  { type: 'open_url' },
  { type: 'show_message' },
  { type: 'back' },
  { type: 'home' },
];

function ActionGlyph({ type, color }: { type: ActionType; color: string }) {
  switch (type) {
    case 'tap':
    case 'double_tap':
      return <MousePointerClick size={17} color={color} />;
    case 'long_press':
      return <Fingerprint size={17} color={color} />;
    case 'swipe':
      return <MoveRight size={17} color={color} />;
    case 'text_input':
      return <Keyboard size={17} color={color} />;
    case 'wait':
      return <Clock size={17} color={color} />;
    case 'app_launch':
      return <Smartphone size={17} color={color} />;
    case 'wait_app':
      return <Hourglass size={17} color={color} />;
    case 'click_element':
      return <Crosshair size={17} color={color} />;
    case 'wait_element':
      return <ScanSearch size={17} color={color} />;
    case 'open_url':
      return <Globe size={17} color={color} />;
    case 'show_message':
      return <Bell size={17} color={color} />;
    case 'back':
      return <CornerUpLeft size={17} color={color} />;
    default:
      return <Home size={17} color={color} />;
  }
}

export function InsertActionSheet({
  sheetRef,
  onPickAction,
}: InsertActionSheetProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <DetachedSheet sheetRef={sheetRef} scrollable>
      <View className="gap-4">
        <Text className={`text-[18px] font-bold text-ink ${textAlign}`}>
          {t('detail.insertActionTitle')}
        </Text>

        <View className={`${rowDir} flex-wrap gap-2`}>
          {WIZARD_ACTIONS.map((item) => (
            <View key={item.type} style={{ width: '48.5%' }}>
              <ScalePressable
                scaleTo={0.95}
                onPress={() => {
                  sheetRef.current?.dismiss();
                  onPickAction(item.type);
                }}
                className={`${rowDir} items-center gap-2.5 bg-well rounded-[16px] px-3.5 py-3`}
              >
                <ActionGlyph type={item.type} color={tokens.accentInk} />
                <Text
                  numberOfLines={1}
                  className={`flex-1 text-[13px] font-semibold text-ink ${textAlign}`}
                >
                  {t(`actions.${item.type}`)}
                </Text>
              </ScalePressable>
            </View>
          ))}
        </View>
      </View>
    </DetachedSheet>
  );
}
