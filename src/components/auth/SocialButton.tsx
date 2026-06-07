import React, { useRef } from 'react';
import {
  TouchableOpacity, Text, View,
  StyleSheet, Animated, ActivityIndicator,
} from 'react-native';
import { Svg, Path } from 'react-native-svg';
import { Colors, Spacing, Radius, Shadow } from '@/constants';

interface SocialButtonProps {
  onPress:   () => void;
  loading?:  boolean;
  disabled?: boolean;
}

// Official 4-colour Google "G" built from SVG paths — no asset file needed
const GoogleG = () => (
  <Svg width={18} height={18} viewBox="0 0 18 18">
    <Path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908C16.658 13.075 17.64 11.268 17.64 9.2z" fill="#4285F4" />
    <Path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853" />
    <Path d="M3.964 10.706c-.18-.54-.282-1.117-.282-1.706s.102-1.166.282-1.706V4.962H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.038l3.007-2.332z" fill="#FBBC05" />
    <Path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.962L3.964 7.294C4.672 5.167 6.656 3.58 9 3.58z" fill="#EA4335" />
  </Svg>
);

const SocialButton: React.FC<SocialButtonProps> = ({
  onPress, loading = false, disabled = false,
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn  = () => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  const onPressOut = () => Animated.spring(scale, { toValue: 1,    useNativeDriver: true, speed: 50, bounciness: 4 }).start();

  return (
    <Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={disabled || loading}
        style={[styles.btn, (disabled || loading) && styles.disabled]}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#3C4043" />
        ) : (
          <>
            {/* Icon zone */}
            <View style={styles.iconZone}>
              <GoogleG />
            </View>

            {/* Vertical separator — exactly like the web version */}
            <View style={styles.separator} />

            {/* Label */}
            <Text style={styles.label}>Continue with Google</Text>

            {/* Right spacer keeps text visually centred */}
            <View style={styles.spacer} />
          </>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  btn: {
    flexDirection:   'row',
    alignItems:      'center',
    height:          48,
    borderWidth:     1,
    borderColor:     '#DADCE0',
    borderRadius:    4,            // Google spec: 4px, NOT 12px
    backgroundColor: '#FFFFFF',
    // min width so it never collapses on narrow screens
    minWidth:        240,
    alignSelf:       'center',    // NOT full width
    ...Shadow.sm,
  },
  iconZone: {
    width:           48,
    alignItems:      'center',
    justifyContent:  'center',
  },
  separator: {
    width:           1,
    height:          24,
    backgroundColor: '#DADCE0',
  },
  label: {
    flex:            1,
    textAlign:       'center',
    fontSize:        14,
    fontWeight:      '500',      // Roboto Medium
    color:           '#3C4043',  // Google spec text colour
    letterSpacing:   0.25,
  },
  spacer: {
    width: 48,                   // mirrors iconZone width — centres the text
  },
  disabled: { opacity: 0.55 },
});

export default SocialButton;