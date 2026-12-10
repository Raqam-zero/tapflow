import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';

interface FormFieldProps extends Omit<TextInputProps, 'onChangeText'> {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
}

export function FormField({
  label,
  value,
  onChangeText,
  error,
  ...rest
}: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  const tokens = useDesignTokens();
  const { isRTL } = useAppI18n();

  const borderColor = error
    ? tokens.danger
    : focused
      ? tokens.accentStroke
      : tokens.borderSubtle;

  return (
    <View className="gap-1.5">
      <Text
        className={`text-[13px] font-semibold text-ink-secondary ${
          isRTL ? 'text-right' : 'text-left'
        }`}
      >
        {label}
      </Text>
      <View
        className="h-12 rounded-[12px] bg-well px-3.5 flex-row items-center"
        style={{ borderWidth: focused || error ? 1.5 : 1, borderColor }}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholderTextColor={tokens.inkMuted}
          selectionColor={tokens.accentStroke}
          textAlign={isRTL ? 'right' : 'left'}
          className="flex-1 text-[14px] font-sans text-ink"
          {...rest}
        />
      </View>
      {error ? (
        <Text
          className={`text-[12px] font-medium text-danger ${
            isRTL ? 'text-right' : 'text-left'
          }`}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
