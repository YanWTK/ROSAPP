import React from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

interface VideoStreamProps {
  uri: string;
  onError: () => void;
  onLoad: () => void;
}

export function VideoStream({ uri, onError, onLoad }: VideoStreamProps) {
  return (
    <View style={styles.container}>
      <WebView
        source={{ uri }}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        startInLoadingState
        onError={onError}
        onLoadStart={onLoad}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%'
  },
  webview: {
    flex: 1,
    backgroundColor: '#E9EDF5'
  }
});
