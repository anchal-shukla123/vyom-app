import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, TextInput,
  StyleSheet,
} from 'react-native';
import { Colors, FontSize, Spacing, Radius } from '@/constants';

const SUGGESTED = ['#SummerVibes', '#LocalFashion', '#Indore', '#Handmade', '#Organic'];

interface HashtagPickerProps {
  tags:     string[];
  onChange: (tags: string[]) => void;
}

const HashtagPicker: React.FC<HashtagPickerProps> = ({ tags, onChange }) => {
  const [adding,  setAdding]  = useState(false);
  const [input,   setInput]   = useState('');

  const addTag = (tag: string) => {
    const clean = tag.startsWith('#') ? tag : `#${tag}`;
    if (clean.length > 1 && !tags.includes(clean)) {
      onChange([...tags, clean]);
    }
    setInput('');
    setAdding(false);
  };

  const removeTag = (tag: string) =>
    onChange(tags.filter((t) => t !== tag));

  return (
    <View style={s.container}>
      {/* Existing + suggested chips */}
      <View style={s.chipRow}>
        {tags.map((tag) => (
          <TouchableOpacity
            key={tag}
            style={s.chip}
            onPress={() => removeTag(tag)}
            activeOpacity={0.7}
          >
            <Text style={s.chipText}>{tag}</Text>
            <Text style={s.chipX}>×</Text>
          </TouchableOpacity>
        ))}

        {/* Suggested chips (not yet added) */}
        {SUGGESTED.filter((t) => !tags.includes(t)).slice(0, 3).map((tag) => (
          <TouchableOpacity
            key={tag}
            style={s.suggChip}
            onPress={() => addTag(tag)}
            activeOpacity={0.7}
          >
            <Text style={s.suggText}>{tag}</Text>
          </TouchableOpacity>
        ))}

        {/* Add tag button / input */}
        {adding ? (
          <TextInput
            style={s.input}
            value={input}
            onChangeText={setInput}
            autoFocus
            placeholder="#tag"
            placeholderTextColor={Colors.gray400}
            returnKeyType="done"
            onSubmitEditing={() => input.trim() && addTag(input.trim())}
            onBlur={() => { if (!input.trim()) setAdding(false); }}
          />
        ) : (
          <TouchableOpacity style={s.addBtn} onPress={() => setAdding(true)}>
            <Text style={s.addText}>+ Add Tag</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  container: {},
  chipRow: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           Spacing[2],
    alignItems:    'center',
  },
  chip: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: Colors.primaryBg,
    borderRadius:    Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical:   Spacing[1],
    borderWidth:     1,
    borderColor:     Colors.primaryBorder,
    gap:             Spacing[1],
  },
  chipText: {
    fontSize:   FontSize.sm,
    color:      Colors.primary,
    fontWeight: '600',
  },
  chipX: {
    fontSize:   FontSize.base,
    color:      Colors.primary,
    lineHeight: 18,
  },
  suggChip: {
    backgroundColor: Colors.gray100,
    borderRadius:    Radius.full,
    paddingHorizontal: Spacing[3],
    paddingVertical:   Spacing[1],
    borderWidth:     1,
    borderColor:     Colors.gray200,
  },
  suggText: {
    fontSize:   FontSize.sm,
    color:      Colors.textSecondary,
    fontWeight: '500',
  },
  addBtn: {
    paddingHorizontal: Spacing[3],
    paddingVertical:   Spacing[1],
    borderRadius:    Radius.full,
    borderWidth:     1,
    borderColor:     Colors.gray300,
    borderStyle:     'dashed',
  },
  addText: {
    fontSize:   FontSize.sm,
    color:      Colors.textSecondary,
    fontWeight: '600',
  },
  input: {
    fontSize:    FontSize.sm,
    color:       Colors.textPrimary,
    borderBottomWidth: 1,
    borderColor: Colors.primary,
    minWidth:    80,
    paddingVertical: 2,
  },
});

export default HashtagPicker;
