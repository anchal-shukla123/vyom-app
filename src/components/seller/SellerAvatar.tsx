import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Colors, FontSize, Radius, Shadow } from '@/constants';

interface Props {
  photoUrl: string | null;
  shopName: string;
  canEdit: boolean;
  onUpload: (uri: string, dimensions?: { width?: number; height?: number }) => Promise<void>;
}

export default function SellerAvatar({ photoUrl, shopName, canEdit, onUpload }: Props) {
  const [uploading, setUploading] = useState(false);
  const initial = shopName?.trim()?.[0]?.toUpperCase() || 'S';

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo access to update your shop photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]?.uri) return;

    try {
      setUploading(true);
      await onUpload(result.assets[0].uri, {
        width: result.assets[0].width,
        height: result.assets[0].height,
      });
    } catch (err: any) {
      Alert.alert('Upload failed', err?.message ?? 'Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={[styles.avatar, Shadow.md]}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={styles.image} />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.initial}>{initial}</Text>
          </View>
        )}
        {uploading ? (
          <View style={styles.overlay}>
            <ActivityIndicator color={Colors.white} />
          </View>
        ) : null}
      </View>

      {canEdit && !uploading ? (
        <TouchableOpacity
          style={styles.addButton}
          activeOpacity={0.82}
          accessibilityLabel="Update seller profile photo"
          onPress={pickImage}
        >
          <Text style={styles.addText}>+</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const AVATAR_SIZE = 86;
const ADD_SIZE = 28;

const styles = StyleSheet.create({
  wrap: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    marginRight: 14,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    overflow: 'hidden',
    backgroundColor: Colors.primaryBg,
    borderWidth: 3,
    borderColor: Colors.white,
  },
  image: { width: '100%', height: '100%' },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  initial: {
    color: Colors.white,
    fontSize: FontSize['2xl'],
    fontWeight: '900',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  addButton: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: ADD_SIZE,
    height: ADD_SIZE,
    borderRadius: ADD_SIZE / 2,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  addText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: '900',
    lineHeight: 21,
  },
});
