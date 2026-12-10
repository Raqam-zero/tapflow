import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { useDesignTokens } from '@/constants/theme';

interface FormFieldProps extends Omit<TextInputProps, 'onChangeText'> {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  helperText?: string;
  multiline?: boolean;
  rightAdornment?: React.ReactNode;
}

export function FormField({
  label,
  value,
  onChangeText,
  error,
  helperText,
  multiline = false,
  rightAdornment,
  ...rest
}: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  const tokens = useDesignTokens();

  const borderColor = error
    ? tokens.danger
    : focused
      ? tokens.accentStroke
      : tokens.borderSubtle;

  return (
    <View className="gap-1.5">
      <Text className="text-[13px] font-semibold text-ink-secondary">
        {label}
      </Text>

      <View
        className={`rounded-[12px] bg-card px-3.5 flex-row items-center ${
          multiline ? 'min-h-[88px] py-3 items-start' : 'h-12'
        }`}
        style={{
          borderWidth: focused || error ? 1.5 : 1,
          borderColor,
        }}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          placeholderTextColor={tokens.inkMuted}
          selectionColor={tokens.accentStroke}
          className="flex-1 text-[14px] font-sans text-ink"
          {...rest}
        />
        {rightAdornment ? <View className="ml-2">{rightAdornment}</View> : null}
      </View>

      {error ? (
        <Text className="text-[12px] font-medium text-danger">{error}</Text>
      ) : helperText ? (
        <Text className="text-[12px] font-sans text-ink-muted">
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}
