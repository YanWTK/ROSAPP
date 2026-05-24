import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { colors } from '../theme/colors';

interface ControlButtonProps {
  label: string;
  icon?: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'stop';
  style?: StyleProp<ViewStyle>;
}

const variantColors = {
  primary: ['#FFFFFF', '#ECF2FF'] as const,
  secondary: ['#FFFFFF', '#F7F8FA'] as const,
  danger: ['#FFF5F5', '#FEE4E2'] as const,
  stop: ['#FFFBEB', '#FEF3C7'] as const
};

export function ControlButton({
  label,
  icon,
  onPress,
  variant = 'primary',
  style
}: ControlButtonProps) {
  const isDanger = variant === 'danger';
  const isSecondary = variant === 'secondary';
  const isStop = variant === 'stop';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.wrapper, pressed && styles.pressed, style]}
    >
      <LinearGradient
        colors={variantColors[variant]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.button, isDanger && styles.danger, isStop && styles.stop]}
      >
        {icon ? <Text style={[styles.icon, (isDanger || isStop) && styles.highlightText]}>{icon}</Text> : null}
        <Text
          style={[
            styles.label,
            isDanger && styles.dangerText,
            isStop && styles.highlightText,
            isSecondary && styles.secondaryText
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    minHeight: 58,
    borderRadius: 18,
    overflow: 'hidden',
    flex: 1
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.82
  },
  button: {
    minHeight: 58,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(17,24,39,0.08)'
  },
  danger: {
    minHeight: 68,
    borderColor: 'rgba(217,45,32,0.18)'
  },
  stop: {
    borderColor: 'rgba(197,138,26,0.18)'
  },
  icon: {
    color: colors.black,
    fontSize: 18,
    fontWeight: '900'
  },
  label: {
    color: colors.black,
    fontSize: 15,
    fontWeight: '900'
  },
  dangerText: {
    color: colors.red
  },
  secondaryText: {
    color: colors.black
  },
  highlightText: {
    color: colors.black
  }
});
