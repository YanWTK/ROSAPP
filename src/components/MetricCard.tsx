import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import { GlassCard } from './GlassCard';

interface MetricCardProps {
  label: string;
  value: string;
  accent?: string;
  progress?: number;
}

export function MetricCard({ label, value, accent = colors.cyan, progress }: MetricCardProps) {
  return (
    <GlassCard style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color: accent }]}>{value}</Text>
      {typeof progress === 'number' ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.max(0, Math.min(100, progress))}%`, backgroundColor: accent }]} />
        </View>
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8
  },
  value: {
    fontSize: 21,
    fontWeight: '900'
  },
  track: {
    height: 7,
    marginTop: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(15,23,42,0.08)',
    overflow: 'hidden'
  },
  fill: {
    height: '100%',
    borderRadius: 999
  }
});
