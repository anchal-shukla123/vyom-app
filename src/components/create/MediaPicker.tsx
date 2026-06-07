import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Image, Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { CreationMode, MediaItem } from '@/types/database.types';
import { Colors, FontSize, Spacing, Radius } from '@/constants';

const THUMB = 84;

interface MediaPickerProps {
  selected: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  maxItems?: number;
  variant?: CreationMode;
}

const VARIANT = {
  post: {
    color: Colors.primary,
    bg: Colors.primaryBg,
    title: 'Add Media',
    hint: 'Photos and videos from your device',
    frame: null,
  },
  reel: {
    color: Colors.purple,
    bg: Colors.purpleBg,
    title: 'Reel Video',
    hint: 'Vertical video, one clip',
    frame: 'reel',
  },
  story: {
    color: Colors.amber,
    bg: Colors.amberBg,
    title: 'Story Media',
    hint: 'Full-screen story, expires in 24 hours',
    frame: 'story',
  },
  live: {
    color: Colors.primary,
    bg: Colors.primaryBg,
    title: 'Live Preview',
    hint: 'No media needed before going live',
    frame: null,
  },
  product: {
    color: Colors.green,
    bg: Colors.greenBg,
    title: 'Product Photos',
    hint: 'Clear catalogue images',
    frame: null,
  },
};

const MediaPicker: React.FC<MediaPickerProps> = ({
  selected, onChange, maxItems = 10, variant = 'post',
}) => {
  const theme = VARIANT[variant] || VARIANT.post;

  const openLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photos and videos.');
      return;
    }

    const remaining = maxItems - selected.length;
    if (remaining <= 0) {
      Alert.alert('Max reached', `You can add up to ${maxItems} files.`);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsMultipleSelection: maxItems > 1,
      selectionLimit: remaining,
      quality: 0.85,
      exif: false,
    });

    if (!result.canceled && result.assets.length > 0) {
      const newItems: MediaItem[] = result.assets.map((a) => ({
        uri: a.uri,
        type: a.type === 'video' ? 'video' : 'image',
        duration: a.duration ?? undefined,
        width: a.width,
        height: a.height,
      }));
      onChange([...selected, ...newItems]);
    }
  };

  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow camera access.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: variant === 'reel' ? ImagePicker.MediaTypeOptions.Videos : ImagePicker.MediaTypeOptions.All,
      quality: 0.85,
    });

    if (!result.canceled) {
      const a = result.assets[0];
      onChange([...selected, {
        uri: a.uri,
        type: a.type === 'video' ? 'video' : 'image',
        width: a.width,
        height: a.height,
      }]);
    }
  };

  const handleAdd = () => {
    Alert.alert(theme.title, 'Choose a source', [
      { text: 'Camera', onPress: openCamera },
      { text: 'Photo Library', onPress: openLibrary },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const removeItem = (idx: number) => {
    const next = [...selected];
    next.splice(idx, 1);
    onChange(next);
  };

  const renderThumbs = () => selected.length > 0 && (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.thumbsRow}
      style={s.thumbsScroll}
    >
      {selected.map((item, idx) => (
        <View key={`${item.uri}_${idx}`} style={s.thumb}>
          <Image source={{ uri: item.uri }} style={s.thumbImg} resizeMode="cover" />

          {item.type === 'video' && (
            <View style={s.vidBadge}><Text style={s.vidText}>PLAY</Text></View>
          )}

          <View style={[s.numBadge, { backgroundColor: theme.color }]}>
            <Text style={s.numText}>{idx + 1}</Text>
          </View>

          <TouchableOpacity
            style={s.removeBtn}
            onPress={() => removeItem(idx)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Text style={s.removeText}>x</Text>
          </TouchableOpacity>
        </View>
      ))}

      {selected.length < maxItems && (
        <TouchableOpacity
          style={[s.addThumb, { borderColor: theme.color, backgroundColor: theme.bg }]}
          onPress={handleAdd}
        >
          <Text style={[s.plus, { color: theme.color }]}>+</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );

  if (theme.frame) {
    const first = selected[0];
    return (
      <View style={s.container}>
        <View style={[s.previewShell, { backgroundColor: theme.bg }]}>
          <TouchableOpacity
            style={[
              s.previewFrame,
              theme.frame === 'story' ? s.storyFrame : s.reelFrame,
              { borderColor: theme.color, backgroundColor: theme.frame === 'reel' ? Colors.ink : Colors.white },
            ]}
            onPress={handleAdd}
            activeOpacity={0.85}
          >
            {first ? (
              <Image source={{ uri: first.uri }} style={s.previewImage} resizeMode="cover" />
            ) : (
              <View style={s.previewEmpty}>
                <Text style={[s.previewPlus, { color: theme.color }]}>+</Text>
                <Text style={[s.previewTitle, theme.frame === 'reel' && { color: Colors.white }]}>
                  {theme.title}
                </Text>
                <Text style={[s.previewHint, theme.frame === 'reel' && { color: Colors.gray300 }]}>
                  {theme.hint}
                </Text>
              </View>
            )}
            <View style={s.previewBadge}>
              <Text style={s.previewBadgeText}>{theme.frame === 'reel' ? 'REEL' : 'STORY'}</Text>
            </View>
          </TouchableOpacity>
        </View>
        {renderThumbs()}
      </View>
    );
  }

  return (
    <View style={s.container}>
      <TouchableOpacity
        style={[s.addTile, { borderColor: theme.color, backgroundColor: theme.bg }]}
        onPress={handleAdd}
        activeOpacity={0.75}
      >
        <View style={[s.addCircle, { borderColor: theme.color }]}>
          <Text style={[s.plus, { color: theme.color }]}>+</Text>
        </View>
        <View style={s.addText}>
          <Text style={[s.addLabel, { color: theme.color }]}>{theme.title}</Text>
          <Text style={s.addHint}>
            {selected.length > 0
              ? `${selected.length} item${selected.length > 1 ? 's' : ''} selected`
              : theme.hint}
          </Text>
        </View>
        <Text style={[s.addChev, { color: theme.color }]}>{'>'}</Text>
      </TouchableOpacity>
      {renderThumbs()}
    </View>
  );
};

const s = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
  },
  addTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
    paddingVertical: Spacing[4],
    paddingHorizontal: Spacing[4],
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
  },
  addCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  plus: {
    fontSize: 24,
    lineHeight: 26,
    fontWeight: '600',
  },
  addText: { flex: 1 },
  addLabel: { fontSize: FontSize.base, fontWeight: '800' },
  addHint: { fontSize: FontSize.xs, color: Colors.textTertiary, marginTop: 2 },
  addChev: { fontSize: 18, fontWeight: '600' },
  previewShell: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray100,
  },
  previewFrame: {
    alignSelf: 'center',
    borderWidth: 2,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  reelFrame: {
    width: 190,
    height: 320,
  },
  storyFrame: {
    width: 210,
    height: 320,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[5],
  },
  previewPlus: {
    fontSize: 42,
    lineHeight: 46,
    fontWeight: '500',
  },
  previewTitle: {
    marginTop: Spacing[2],
    fontSize: FontSize.lg,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  previewHint: {
    marginTop: Spacing[1],
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  previewBadge: {
    position: 'absolute',
    top: Spacing[3],
    left: Spacing[3],
    paddingHorizontal: Spacing[2],
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  previewBadgeText: {
    fontSize: 10,
    color: Colors.white,
    fontWeight: '900',
    letterSpacing: 0,
  },
  thumbsScroll: { marginTop: Spacing[3] },
  thumbsRow: { gap: Spacing[2], paddingBottom: 2 },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  thumbImg: { width: THUMB, height: THUMB },
  vidBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  vidText: { fontSize: 8, color: '#fff', fontWeight: '800' },
  numBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { fontSize: 10, fontWeight: '800', color: '#fff' },
  removeBtn: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: { fontSize: 12, color: '#fff', lineHeight: 15, fontWeight: '800' },
  addThumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default MediaPicker;
