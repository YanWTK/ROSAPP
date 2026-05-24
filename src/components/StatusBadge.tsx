import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

interface StatusBadgeProps {
  label: string;
  active?: boolean;
  tone?: 'cyan' | 'green' | 'yellow' | 'red';
}

export function StatusBadge({ label, active = true, tone = 'green' }: StatusBadgeProps) {
  const toneColor = active ? colors[tone] : colors.subtle;
  return (
    <View style={[styles.badge, { borderColor: `${toneColor}66` }]}>
      <View style={[styles.dot, { backgroundColor: toneColor }]} />
      <Text style={[styles.text, { color: active ? colors.text : colors.muted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(15,23,42,0.03)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  text: {
    fontSize: 12,
    fontWeight: '800'
  }
});
