import React from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
} from 'react-native';
import { CreationMode } from '@/types/database.types';
import { Colors, FontSize, Spacing, Radius } from '@/constants';

interface ModeTab {
  key: CreationMode;
  label: string;
  icon: string;
  color: string;
  bgColor: string;
}

const MODES: ModeTab[] = [
  { key: 'post', label: 'Post', icon: 'P', color: Colors.primary, bgColor: '#FFF0F3' },
  { key: 'reel', label: 'Reel', icon: 'R', color: '#7B61FF', bgColor: '#F5F3FF' },
  { key: 'live', label: 'Go Live', icon: 'L', color: Colors.primaryDark, bgColor: '#FFF0F3' },
  { key: 'product', label: 'Product', icon: '$', color: Colors.green, bgColor: '#F0FDF4' },
];

interface ModeTabsProps {
  selected: CreationMode;
  onSelect: (mode: CreationMode) => void;
}

const ModeTabs: React.FC<ModeTabsProps> = ({ selected, onSelect }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={s.row}
    style={s.container}
  >
    {MODES.map((m) => {
      const isActive = selected === m.key;
      return (
        <TouchableOpacity
          key={m.key}
          style={[
            s.tab,
            isActive && { borderColor: m.color, backgroundColor: m.bgColor },
          ]}
          onPress={() => onSelect(m.key)}
          activeOpacity={0.75}
        >
          <View style={[s.iconBox, isActive && { borderColor: m.color, backgroundColor: Colors.white }]}>
            <Text style={[s.iconText, isActive && { color: m.color }]}>{m.icon}</Text>
          </View>
          <Text style={[s.label, isActive && { color: m.color, fontWeight: '800' }]}>
            {m.label}
          </Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>
);

const s = StyleSheet.create({
  container: { flexGrow: 0, backgroundColor: Colors.white },
  row: {
    paddingHorizontal: Spacing[5],
    gap: Spacing[3],
    paddingVertical: Spacing[2],
  },
  tab: {
    alignItems: 'center',
    gap: Spacing[1],
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    backgroundColor: Colors.white,
    minWidth: 64,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray50,
  },
  iconText: {
    fontSize: FontSize.sm,
    fontWeight: '900',
    color: Colors.gray400,
  },
  label: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0,
  },
});

export default ModeTabs;
