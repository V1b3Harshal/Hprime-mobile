import React from 'react';
import { View, Platform, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

const LOADER_CSS = `
  :root {
    --path: rgba(255, 255, 255, 0.4);
    --dot: #E50914;
    --duration: 3s;
  }

  body {
    margin: 0;
    padding: 0;
    background-color: transparent;
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
    overflow: hidden;
  }

  .loader-container {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .loader {
    width: 64px;
    height: 64px;
    position: relative;
    display: inline-block;
    margin: 0 24px;
  }

  .loader:before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    position: absolute;
    display: block;
    background: var(--dot);
    top: 54px;
    left: 28px;
    transform: translate(-24px, -24px);
    animation: dotRect var(--duration) cubic-bezier(0.785, 0.135, 0.15, 0.86) infinite;
  }

  .loader svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  .loader svg rect, .loader svg polygon, .loader svg circle {
    fill: none;
    stroke: var(--path);
    stroke-width: 10px;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .loader svg polygon {
    stroke-dasharray: 145 76 145 76;
    stroke-dashoffset: 0;
    animation: pathTriangle var(--duration) cubic-bezier(0.785, 0.135, 0.15, 0.86) infinite;
  }

  .loader svg rect {
    stroke-dasharray: 192 64 192 64;
    stroke-dashoffset: 0;
    animation: pathRect var(--duration) cubic-bezier(0.785, 0.135, 0.15, 0.86) infinite;
  }

  .loader svg circle {
    stroke-dasharray: 150 50 150 50;
    stroke-dashoffset: 75;
    animation: pathCircle var(--duration) cubic-bezier(0.785, 0.135, 0.15, 0.86) infinite;
  }

  .loader.triangle {
    width: 68px;
  }

  .loader.triangle:before {
    left: 31px;
    transform: translate(-14px, -24px);
    animation: dotTriangle var(--duration) cubic-bezier(0.785, 0.135, 0.15, 0.86) infinite;
  }

  @keyframes pathTriangle {
    33% { stroke-dashoffset: 74; }
    66% { stroke-dashoffset: 147; }
    100% { stroke-dashoffset: 221; }
  }

  @keyframes dotTriangle {
    33% { transform: translate(0, 0); }
    66% { transform: translate(14px, -24px); }
    100% { transform: translate(-14px, -24px); }
  }

  @keyframes pathRect {
    25% { stroke-dashoffset: 64; }
    50% { stroke-dashoffset: 128; }
    75% { stroke-dashoffset: 192; }
    100% { stroke-dashoffset: 256; }
  }

  @keyframes dotRect {
    25% { transform: translate(0, 0); }
    50% { transform: translate(24px, -24px); }
    75% { transform: translate(0, -48px); }
    100% { transform: translate(-24px, -24px); }
  }

  @keyframes pathCircle {
    25% { stroke-dashoffset: 125; }
    50% { stroke-dashoffset: 175; }
    75% { stroke-dashoffset: 225; }
    100% { stroke-dashoffset: 275; }
  }
`;

const LOADER_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>${LOADER_CSS}</style>
</head>
<body>
  <div class="loader-container">
    <div class="loader">
      <svg viewBox="0 0 80 80">
        <circle r="32" cy="40" cx="40" id="test" />
      </svg>
    </div>
    <div class="loader triangle">
      <svg viewBox="0 0 86 80">
        <polygon points="43 8 79 72 7 72" />
      </svg>
    </div>
    <div class="loader">
      <svg viewBox="0 0 80 80">
        <rect height="64" width="64" y="8" x="8" />
      </svg>
    </div>
  </div>
</body>
</html>
`;

export interface FireLoaderProps {
  scale?: number;
  size?: number; // Added for compatibility
}

export function FireLoader({ scale = 0.65, size }: FireLoaderProps) {
  // Base dimensions that comfortably fit the 3 icons without clipping
  const baseWidth = 380;
  const baseHeight = 120;
  
  const width = size || (baseWidth * scale);
  const height = size ? (size * 0.45) : (baseHeight * scale);

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { width, height }]}>
        <style dangerouslySetInnerHTML={{ __html: LOADER_CSS }} />
        <div className="loader-container" style={{ transform: `scale(${scale})` }}>
          <div className="loader">
            <svg viewBox="0 0 80 80">
              <circle r="32" cy="40" cx="40" id="test" />
            </svg>
          </div>
          <div className="loader triangle">
            <svg viewBox="0 0 86 80">
              <polygon points="43 8 79 72 7 72" />
            </svg>
          </div>
          <div className="loader">
            <svg viewBox="0 0 80 80">
              <rect height="64" width="64" y="8" x="8" />
            </svg>
          </div>
        </div>
      </View>
    );
  }

  return (
    <View style={[styles.container, { width, height }]}>
      <WebView
        source={{ html: LOADER_HTML }}
        style={{
          width: baseWidth,
          height: baseHeight,
          backgroundColor: 'transparent',
          transform: [{ scale }]
        }}
        scrollEnabled={false}
        bounces={false}
        originWhitelist={['*']}
        transparent={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
});
