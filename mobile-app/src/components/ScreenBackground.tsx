import React from 'react';
import { View, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function ScreenBackground() {
  return (
    <>
      {/* Solid Dark Base Background */}
      <View style={{ position: 'absolute', top: 0, left: 0, width: screenWidth, height: screenHeight, backgroundColor: '#020617' }} />

      {/* Abstract Background Shapes */}
      <View style={{ position: 'absolute', top: 0, left: 0, width: screenWidth, height: screenHeight, overflow: 'hidden', pointerEvents: 'none' }}>
        <LinearGradient
          colors={['rgba(59,130,246,0.35)', 'transparent']}
          style={{ position: 'absolute', top: -100, left: -50, width: screenWidth * 0.8, height: screenWidth * 0.8, borderRadius: screenWidth * 0.4 }}
        />
        <LinearGradient
          colors={['rgba(139,92,246,0.25)', 'transparent']}
          style={{ position: 'absolute', top: '25%', right: -100, width: screenWidth, height: screenWidth, borderRadius: screenWidth * 0.5 }}
        />
        <LinearGradient
          colors={['rgba(16,185,129,0.2)', 'transparent']}
          style={{ position: 'absolute', bottom: '10%', left: -50, width: screenWidth * 1.2, height: screenWidth * 1.2, borderRadius: screenWidth * 0.6 }}
        />
      </View>

      {/* Glass Layer over Background */}
      <View style={{ position: 'absolute', top: 0, left: 0, width: screenWidth, height: screenHeight, backgroundColor: 'rgba(2, 6, 23, 0.85)', pointerEvents: 'none' }} />
    </>
  );
}
