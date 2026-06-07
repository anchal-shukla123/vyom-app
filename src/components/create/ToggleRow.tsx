import React, { useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated,
} from 'react-native';
import { Colors, FontSize, Spacing, Radius } from '@/constants';

interface ToggleRowProps {
  label:       string;
  description?: string;
  value:       boolean;
  onChange:    (v: boolean) => void;
  disabled?:   boolean;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  label, description, value, onChange, disabled = false,
}) => {
  const translateX = useRef(new Animated.Value(value ? 22 : 2)).current;
  const bgAnim     = useRef(new Animated.Value(value ? 1 : 0)).current;

  const toggle = () => {
    if (disabled) return;
    const next = !value;
    Animated.parallel([
      Animated.spring(translateX, {
        toValue:       next ? 22 : 2,
        useNativeDriver: true,
        speed:         30,
        bounciness:    4,
      }),
      Animated.timing(bgAnim, {
        toValue:   next ? 1 : 0,
        duration:  150,
        useNativeDriver: false,
      }),
    ]).start();
    onChange(next);
  };

  const bgColor = bgAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: [Colors.gray200, Colors.primary],
  });

  return (
    <View style={[s.row, disabled && s.rowDisabled]}>
      <View style={s.textCol}>
        <Text style={s.label}>{label}</Text>
        {description && <Text style={s.desc}>{description}</Text>}
      </View>

      <TouchableOpacity
        onPress={toggle}
        activeOpacity={0.85}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Animated.View style={[s.track, { backgroundColor: bgColor }]}>
          <Animated.View
            style={[s.thumb, { transform: [{ translateX }] }]}
          />
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
};

const s = StyleSheet.create({
  row: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  rowDisabled: { opacity: 0.45 },
  textCol: { flex: 1, paddingRight: Spacing[4] },
  label: {
    fontSize:   FontSize.base,
    fontWeight: '700',
    color:      Colors.textPrimary,
    marginBottom: 2,
  },
  desc: {
    fontSize: FontSize.xs,
    color:    Colors.textTertiary,
    lineHeight: 16,
  },
  track: {
    width:        48,
    height:       26,
    borderRadius: 13,
    justifyContent: 'center',
  },
  thumb: {
    width:           22,
    height:          22,
    borderRadius:    11,
    backgroundColor: Colors.white,
    shadowColor:     '#000',
    shadowOffset:    { width: 0, height: 1 },
    shadowOpacity:   0.15,
    shadowRadius:    3,
    elevation:       3,
  },
});

export default ToggleRow;
