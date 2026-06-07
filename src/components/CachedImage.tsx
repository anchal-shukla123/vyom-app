import React from 'react';
import { Image, ImageProps } from 'expo-image';

type CachedImageProps = Omit<ImageProps, 'cachePolicy'> & {
  cachePolicy?: ImageProps['cachePolicy'];
};

export default function CachedImage({ cachePolicy = 'memory-disk', transition = 120, ...props }: CachedImageProps) {
  return <Image cachePolicy={cachePolicy} transition={transition} {...props} />;
}
