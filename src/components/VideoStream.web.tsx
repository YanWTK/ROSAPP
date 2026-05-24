import React from 'react';
import { Image, StyleSheet } from 'react-native';

interface VideoStreamProps {
  uri: string;
  onError: () => void;
  onLoad: () => void;
}

export function VideoStream({ uri, onError, onLoad }: VideoStreamProps) {
  return <Image source={{ uri }} style={styles.image} onError={onError} onLoad={onLoad} resizeMode="contain" />;
}

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E9EDF5'
  }
});
