import React from 'react';
import { View, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function ScreenBackground() {
  return (
    <>
      {/* Solid Midnight Navy Base Background */}
      <View style={{ position: 'absolute', top: 0, left: 0, width: screenWidth, height: screenHeight, backgroundColor: '#020611' }} />

      {/* Executive Sapphire / Deep Indigo Gradients */}
      <View style={{ position: 'absolute', top: 0, left: 0, width: screenWidth, height: screenHeight, overflow: 'hidden', pointerEvents: 'none' }}>
        
        {/* Massive Sapphire Sweep (Top Left to Center) */}
        <LinearGradient
          colors={['rgba(30, 58, 138, 0.45)', 'transparent']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ position: 'absolute', top: '-10%', left: '-10%', width: screenWidth * 1.5, height: screenWidth * 1.5, borderRadius: screenWidth, transform: [{ scaleX: 1.2 }] }}
        />

        {/* Deep Indigo Anchor (Bottom Right) */}
        <LinearGradient
          colors={['rgba(49, 46, 129, 0.55)', 'transparent']}
          start={{ x: 1, y: 1 }} end={{ x: 0, y: 0 }}
          style={{ position: 'absolute', bottom: '-20%', right: '-20%', width: screenWidth * 1.4, height: screenWidth * 1.4, borderRadius: screenWidth, transform: [{ scaleY: 1.1 }] }}
        />

        {/* Muted Slate Highlight (Center Top) */}
        <LinearGradient
          colors={['rgba(51, 65, 85, 0.25)', 'transparent']}
          start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
          style={{ position: 'absolute', top: 0, left: '20%', width: screenWidth * 0.8, height: screenWidth * 0.6, borderRadius: screenWidth * 0.5 }}
        />

      </View>

      {/* Premium Matte Glass Overlay - Blends everything smoothly */}
      <View style={{ position: 'absolute', top: 0, left: 0, width: screenWidth, height: screenHeight, backgroundColor: 'rgba(2, 6, 23, 0.85)', pointerEvents: 'none' }} />
    </>
  );
}
