import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

type ImageDimensions = {
  width?: number;
  height?: number;
};

type ResizeAction = {
  resize: {
    width?: number;
    height?: number;
  };
};

type PrepareImageOptions = ImageDimensions & {
  maxDimension?: number;
  quality?: number;
};

export type PreparedImageUpload = {
  base64: string;
  mimeType: 'image/jpeg';
  uri: string;
  width?: number;
  height?: number;
};

export type PreparedVideoUpload = {
  base64: string;
  mimeType: 'video/mp4';
  uri: string;
};

const DEFAULT_IMAGE_MAX_DIMENSION = 1600;
const DEFAULT_IMAGE_QUALITY = 0.72;
const DEFAULT_VIDEO_MAX_SIZE = 720;
const DEFAULT_VIDEO_BITRATE = 1_800_000;
const MIN_VIDEO_SIZE_TO_COMPRESS_MB = 0;

const stripDataUriPrefix = (value: string) => (
  value.includes(',') ? value.split(',')[1] : value
);

const readWebUriAsBase64 = async (uri: string): Promise<string> => {
  const response = await fetch(uri);
  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected media.'));
    reader.onloadend = () => resolve(stripDataUriPrefix(String(reader.result || '')));
    reader.readAsDataURL(blob);
  });
};

export const readUriAsBase64 = async (uri: string): Promise<string> => {
  if (Platform.OS === 'web') {
    return readWebUriAsBase64(uri);
  }

  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
};

const getResizeActions = ({
  width,
  height,
  maxDimension,
}: Required<ImageDimensions> & { maxDimension: number }): ResizeAction[] => {
  const longestSide = Math.max(width, height);
  if (longestSide <= maxDimension) return [];

  return width >= height
    ? [{ resize: { width: maxDimension } }]
    : [{ resize: { height: maxDimension } }];
};

export const prepareImageForUpload = async (
  uri: string,
  options: PrepareImageOptions = {},
): Promise<PreparedImageUpload> => {
  const maxDimension = options.maxDimension ?? DEFAULT_IMAGE_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_IMAGE_QUALITY;
  const hasDimensions = Boolean(options.width && options.height);
  const actions = hasDimensions
    ? getResizeActions({
        width: Number(options.width),
        height: Number(options.height),
        maxDimension,
      })
    : [];

  try {
    const { manipulateAsync, SaveFormat } = await import('expo-image-manipulator');
    const result = await manipulateAsync(uri, actions, {
      base64: true,
      compress: quality,
      format: SaveFormat.JPEG,
    });

    if (!result.base64) {
      throw new Error('Could not prepare image for upload.');
    }

    return {
      base64: stripDataUriPrefix(result.base64),
      mimeType: 'image/jpeg',
      uri: result.uri,
      width: result.width,
      height: result.height,
    };
  } catch (error) {
    console.warn(
      'Image compression is unavailable in this native build; uploading the original image.',
      error,
    );
  }

  return {
    base64: await readUriAsBase64(uri),
    mimeType: 'image/jpeg',
    uri,
    width: options.width,
    height: options.height,
  };
};

export const prepareVideoForUpload = async (uri: string): Promise<PreparedVideoUpload> => {
  if (Platform.OS === 'web') {
    return {
      base64: await readUriAsBase64(uri),
      mimeType: 'video/mp4',
      uri,
    };
  }

  try {
    const { Video } = await import('react-native-compressor');
    const compressedUri = await Video.compress(uri, {
      compressionMethod: 'manual',
      maxSize: DEFAULT_VIDEO_MAX_SIZE,
      bitrate: DEFAULT_VIDEO_BITRATE,
      minimumFileSizeForCompress: MIN_VIDEO_SIZE_TO_COMPRESS_MB,
    });

    return {
      base64: await readUriAsBase64(compressedUri),
      mimeType: 'video/mp4',
      uri: compressedUri,
    };
  } catch (error) {
    console.warn(
      'Video compression is unavailable in this native build; uploading the original video.',
      error,
    );
  }

  return {
    base64: await readUriAsBase64(uri),
    mimeType: 'video/mp4',
    uri,
  };
};
