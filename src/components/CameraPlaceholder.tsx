import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { colors } from '../theme/colors';

interface CameraPlaceholderProps {
  label?: string;
}

export function CameraPlaceholder({ label = '摄像头预览' }: CameraPlaceholderProps) {
  return (
    <View style={styles.frame}>
      <LinearGradient
        colors={['#FFFFFF', '#EEF2F7', '#E8EDF5'] as const}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.preview}
      >
        <View style={styles.grid} />
        <View style={styles.scanLine} />
        <View style={styles.reticle}>
          <View style={styles.reticleInner} />
        </View>
        <View style={styles.footer}>
          <Text style={styles.live}>模拟实时</Text>
          <Text style={styles.label}>{label}</Text>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    aspectRatio: 4 / 3,
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF'
  },
  preview: {
    flex: 1,
    padding: 16,
    justifyContent: 'flex-end'
  },
  grid: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.05)'
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 88,
    height: 2,
    backgroundColor: 'rgba(47,107,255,0.42)'
  },
  reticle: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 86,
    height: 86,
    marginLeft: -43,
    marginTop: -43,
    borderRadius: 43,
    borderWidth: 1,
    borderColor: 'rgba(47,107,255,0.34)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  reticleInner: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(47,107,255,0.78)'
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  live: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '900'
  },
  label: {
    color: colors.black,
    fontSize: 13,
    fontWeight: '800'
  }
});
