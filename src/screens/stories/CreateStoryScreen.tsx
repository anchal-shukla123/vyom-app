import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { useCreateStory } from '@/hooks/useStories';
import { CreatorOverlay, StoryAudience, StoryMediaType, StoryOverlay } from '@/types/story.types';

const STICKERS = [
  '🔥', '❤️', '✨', '💯', '🎉', '🛍️', '⚡', '🙌', '😍', '🎁',
  '⭐', '🌸', '🌼', '💎', '👑', '🧿', '🪩', '💖', '💕', '💫',
  '📍', '🏷️', '🛒', '💰', '📦', '🚚', '✅', '🆕', 'SALE', 'HOT',
  'WOW', 'BEST', 'NEW', '10%', '20%', '50%', '₹99', '₹199', 'LIMITED', 'LIVE',
];
const COLORS = ['#FFFFFF', '#111827', Colors.primary, '#0EA5E9', '#16A34A', '#F59E0B', '#A855F7'];
const MIN_OVERLAY_SCALE = 0.5;
const MAX_OVERLAY_SCALE = 3.5;
const MAX_STORY_SLIDES = 10;
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const AUDIENCES: { label: string; value: StoryAudience }[] = [
  { label: 'Followers', value: 'FOLLOWERS' },
];

type StorySlide = {
  id: string;
  mediaUri: string | null;
  mediaType: StoryMediaType;
  width?: number;
  height?: number;
  overlays: CreatorOverlay[];
};

const makeBlankSlide = (): StorySlide => ({
  id: makeId(),
  mediaUri: null,
  mediaType: 'IMAGE',
  overlays: [],
});

const slideFromAsset = (asset: ImagePicker.ImagePickerAsset): StorySlide => ({
  id: makeId(),
  mediaUri: asset.uri,
  mediaType: asset.type === 'video' ? 'VIDEO' : 'IMAGE',
  width: asset.width,
  height: asset.height,
  overlays: [],
});

const stripSelection = ({ isSelected, ...overlay }: CreatorOverlay): StoryOverlay => overlay;

export default function CreateStoryScreen() {
  const router = useRouter();
  const { mutateAsync, loading } = useCreateStory();
  const [slides, setSlides] = useState<StorySlide[]>(() => [makeBlankSlide()]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [text, setText] = useState('');
  const [textColor, setTextColor] = useState(COLORS[0]);
  const [draftPosition, setDraftPosition] = useState({ x: 0.16, y: 0.34 });
  const [draftScale, setDraftScale] = useState(1);
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  const [audience, setAudience] = useState<StoryAudience>('FOLLOWERS');
  const [publishing, setPublishing] = useState(false);

  const activeSlide = slides[activeSlideIndex] ?? slides[0];
  const selectedOverlay = activeSlide?.overlays.find((overlay) => overlay.isSelected);
  const cleanText = text.trim();
  const isSubmitting = loading || publishing;
  const audienceLabel = useMemo(
    () => AUDIENCES.find((item) => item.value === audience)?.label ?? 'Followers',
    [audience],
  );

  const updateActiveSlide = (updater: (slide: StorySlide) => StorySlide) => {
    setSlides((current) => current.map((slide, index) => (
      index === activeSlideIndex ? updater(slide) : slide
    )));
  };

  const clearDraftText = () => {
    setText('');
    setDraftScale(1);
    setDraftPosition({ x: 0.16, y: 0.34 });
  };

  const resetCreator = () => {
    setSlides([makeBlankSlide()]);
    setActiveSlideIndex(0);
    setPreviewSize({ width: 0, height: 0 });
    clearDraftText();
  };

  const pickMedia = async (source: 'camera' | 'gallery') => {
    const shouldReplaceBlank = slides.length === 1 && !slides[0].mediaUri && slides[0].overlays.length === 0;
    const availableSlots = shouldReplaceBlank ? MAX_STORY_SLIDES : MAX_STORY_SLIDES - slides.length;

    if (availableSlots <= 0) {
      Alert.alert('Story full', `You can add up to ${MAX_STORY_SLIDES} slides at a time.`);
      return;
    }

    const permission = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permission.status !== 'granted') {
      Alert.alert('Permission required', 'Allow media access to create a story.');
      return;
    }

    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.9,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsMultipleSelection: true,
          selectionLimit: availableSlots,
          quality: 0.9,
          allowsEditing: false,
        });

    if (result.canceled || result.assets.length === 0) return;

    const nextSlides = result.assets.slice(0, availableSlots).map(slideFromAsset);

    setSlides((current) => {
      if (shouldReplaceBlank) return nextSlides;
      return [...current, ...nextSlides].slice(0, MAX_STORY_SLIDES);
    });
    setActiveSlideIndex(shouldReplaceBlank ? 0 : Math.min(slides.length, MAX_STORY_SLIDES - 1));
  };

  const buildTextOverlay = (content: string): Omit<CreatorOverlay, 'id'> => ({
    type: 'text',
    content,
    x: draftPosition.x,
    y: draftPosition.y,
    rotation: 0,
    scale: draftScale,
    style: { color: textColor, fontSize: 30, bold: true, align: 'center' },
  });

  const addOverlay = (overlay: Omit<CreatorOverlay, 'id'>) => {
    updateActiveSlide((slide) => ({
      ...slide,
      overlays: [
        ...slide.overlays.map((item) => ({ ...item, isSelected: false })),
        { ...overlay, id: makeId(), isSelected: true },
      ],
    }));
  };

  const addText = () => {
    if (!cleanText) return;
    addOverlay(buildTextOverlay(cleanText));
    clearDraftText();
  };

  const addSticker = (sticker: string) => {
    addOverlay({
      type: 'sticker',
      content: sticker,
      x: 0.28 + Math.random() * 0.18,
      y: 0.3 + Math.random() * 0.2,
      rotation: 0,
      scale: sticker.length > 2 ? 1 : 1.08,
    });
  };

  const updateOverlay = (id: string, patch: Partial<CreatorOverlay>) => {
    updateActiveSlide((slide) => ({
      ...slide,
      overlays: slide.overlays.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const removeOverlay = (id: string) => {
    updateActiveSlide((slide) => ({
      ...slide,
      overlays: slide.overlays.filter((item) => item.id !== id),
    }));
  };

  const selectOverlay = (id: string | null) => {
    updateActiveSlide((slide) => ({
      ...slide,
      overlays: slide.overlays.map((item) => ({ ...item, isSelected: item.id === id })),
    }));
  };

  const resizeSelected = (direction: 'smaller' | 'bigger') => {
    const delta = direction === 'bigger' ? 0.18 : -0.18;

    if (selectedOverlay) {
      const nextScale = clamp(selectedOverlay.scale + delta, MIN_OVERLAY_SCALE, MAX_OVERLAY_SCALE);
      updateOverlay(selectedOverlay.id, { scale: Number(nextScale.toFixed(2)) });
      return;
    }

    if (cleanText) {
      setDraftScale((current) => Number(clamp(current + delta, MIN_OVERLAY_SCALE, MAX_OVERLAY_SCALE).toFixed(2)));
    }
  };

  const removeSlide = (index: number) => {
    if (slides.length === 1) {
      resetCreator();
      return;
    }

    setSlides((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setActiveSlideIndex((current) => Math.max(0, Math.min(current >= index ? current - 1 : current, slides.length - 2)));
  };

  const publish = async () => {
    const preparedSlides = slides
      .map((slide, index) => {
        const overlays = [
          ...slide.overlays.map(stripSelection),
          ...(index === activeSlideIndex && cleanText ? [{ ...buildTextOverlay(cleanText), id: makeId() }] : []),
        ];
        return { ...slide, overlays };
      })
      .filter((slide) => slide.mediaUri || slide.overlays.length > 0);

    if (preparedSlides.length === 0) {
      Alert.alert('Add to your story', 'Choose photos or add text/stickers before sharing.');
      return;
    }

    setPublishing(true);
    try {
      for (const slide of preparedSlides) {
        await mutateAsync({
          mediaUri: slide.mediaUri,
          mediaType: slide.mediaUri ? slide.mediaType : 'IMAGE',
          mediaWidth: slide.width,
          mediaHeight: slide.height,
          overlays: slide.overlays,
          music: null,
          audience,
          duration: 5000,
        });
      }

      resetCreator();
      Alert.alert(
        'Story posted',
        preparedSlides.length > 1
          ? `${preparedSlides.length} story slides are now visible for 24 hours.`
          : 'Your story is now visible for 24 hours.',
        [{ text: 'OK', onPress: () => router.back() }],
      );
    } catch (err: any) {
      Alert.alert('Upload failed', err.message ?? 'Please try again.');
    } finally {
      setPublishing(false);
    }
  };

  const draftOverlay: CreatorOverlay | null = cleanText
    ? {
        ...buildTextOverlay(text),
        id: 'draft-text',
        isSelected: !selectedOverlay,
      }
    : null;
  const selectedScale = selectedOverlay?.scale ?? draftScale;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => { resetCreator(); router.back(); }} style={styles.iconButton}>
            <Text style={styles.iconText}>x</Text>
          </TouchableOpacity>
          <View style={styles.titleBlock}>
            <Text style={styles.title}>Create story</Text>
            <Text style={styles.subtitle}>{slides.length} slide{slides.length > 1 ? 's' : ''}</Text>
          </View>
          <TouchableOpacity onPress={publish} disabled={isSubmitting} style={[styles.shareButton, isSubmitting && styles.disabled]}>
            {isSubmitting ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.shareText}>Share</Text>}
          </TouchableOpacity>
        </View>

        <View
          style={styles.preview}
          onLayout={(event: LayoutChangeEvent) => {
            const { width, height } = event.nativeEvent.layout;
            setPreviewSize({ width, height });
          }}
        >
          {activeSlide?.mediaUri ? (
            <Image source={{ uri: activeSlide.mediaUri }} style={styles.previewImage} resizeMode="cover" />
          ) : (
            <Pressable style={styles.emptyPreview} onPress={() => pickMedia('gallery')}>
              <Text style={styles.emptyTitle}>Build your story</Text>
              <Text style={styles.emptyCopy}>Pick photos, type text, add stickers, then drag everything into place.</Text>
            </Pressable>
          )}

          <View style={styles.slideBars}>
            {slides.map((slide, index) => (
              <View
                key={slide.id}
                style={[styles.slideBar, index === activeSlideIndex && styles.slideBarActive]}
              />
            ))}
          </View>

          {activeSlide?.mediaType === 'VIDEO' && (
            <View style={styles.videoBadge}><Text style={styles.videoText}>VIDEO</Text></View>
          )}

          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => selectOverlay(null)}
            pointerEvents={(activeSlide?.overlays.length || draftOverlay) ? 'box-only' : 'none'}
          />

          {activeSlide?.overlays.map((overlay) => (
            <DraggableOverlay
              key={overlay.id}
              overlay={overlay}
              previewSize={previewSize}
              onSelect={() => selectOverlay(overlay.id)}
              onMove={(x, y) => updateOverlay(overlay.id, { x, y })}
              onScale={(scale) => updateOverlay(overlay.id, { scale })}
              onRemove={() => removeOverlay(overlay.id)}
            />
          ))}

          {draftOverlay ? (
            <DraggableOverlay
              overlay={draftOverlay}
              previewSize={previewSize}
              onSelect={() => selectOverlay(null)}
              onMove={(x, y) => setDraftPosition({ x, y })}
              onScale={setDraftScale}
              onRemove={clearDraftText}
            />
          ) : null}
        </View>

        <ScrollView
          style={styles.controls}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbRow}
          >
            {slides.map((slide, index) => (
              <TouchableOpacity
                key={slide.id}
                style={[styles.thumb, index === activeSlideIndex && styles.thumbActive]}
                onPress={() => {
                  setActiveSlideIndex(index);
                  selectOverlay(null);
                }}
              >
                {slide.mediaUri ? (
                  <Image source={{ uri: slide.mediaUri }} style={styles.thumbImage} resizeMode="cover" />
                ) : (
                  <View style={styles.blankThumb}>
                    <Text style={styles.blankThumbText}>Text</Text>
                  </View>
                )}
                <View style={styles.thumbNumber}>
                  <Text style={styles.thumbNumberText}>{index + 1}</Text>
                </View>
                <TouchableOpacity
                  style={styles.removeSlideButton}
                  onPress={() => removeSlide(index)}
                  hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
                >
                  <Text style={styles.removeSlideText}>x</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))}

            {slides.length < MAX_STORY_SLIDES ? (
              <TouchableOpacity style={styles.addThumb} onPress={() => pickMedia('gallery')}>
                <Text style={styles.addThumbText}>+</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>

          <View style={styles.mediaRow}>
            <TouchableOpacity style={styles.mediaButton} onPress={() => pickMedia('camera')}>
              <Text style={styles.mediaButtonText}>Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaButton} onPress={() => pickMedia('gallery')}>
              <Text style={styles.mediaButtonText}>Gallery</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Text</Text>
          <View style={styles.colorRow}>
            {COLORS.map((color) => (
              <TouchableOpacity
                key={color}
                onPress={() => setTextColor(color)}
                style={[styles.colorDot, { backgroundColor: color }, textColor === color && styles.colorDotActive]}
              />
            ))}
          </View>
          <View style={styles.textRow}>
            <TextInput
              value={text}
              onChangeText={(value) => {
                setText(value);
                if (selectedOverlay) selectOverlay(null);
              }}
              placeholder="Type and watch it appear"
              placeholderTextColor={Colors.textTertiary}
              style={styles.input}
              maxLength={120}
            />
            <TouchableOpacity style={[styles.addButton, !cleanText && styles.disabledSoft]} onPress={addText} disabled={!cleanText}>
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>

          {(selectedOverlay || cleanText) ? (
            <View style={styles.adjustRow}>
              <Text style={styles.adjustLabel} numberOfLines={1}>
                {selectedOverlay ? `Selected ${selectedOverlay.type}` : 'Live text'}
              </Text>
              <TouchableOpacity style={styles.adjustButton} onPress={() => resizeSelected('smaller')}>
                <Text style={styles.adjustButtonText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.scaleValue}>{Math.round(selectedScale * 100)}%</Text>
              <TouchableOpacity style={styles.adjustButton} onPress={() => resizeSelected('bigger')}>
                <Text style={styles.adjustButtonText}>+</Text>
              </TouchableOpacity>
              {selectedOverlay ? (
                <TouchableOpacity style={styles.deleteButton} onPress={() => removeOverlay(selectedOverlay.id)}>
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Stickers</Text>
          <View style={styles.stickerGrid}>
            {STICKERS.map((sticker) => (
              <TouchableOpacity
                key={sticker}
                style={styles.stickerButton}
                onPress={() => addSticker(sticker)}
              >
                <Text style={styles.sticker}>{sticker}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Audience</Text>
          <View style={styles.chipRow}>
            {AUDIENCES.map((item) => (
              <TouchableOpacity
                key={item.value}
                onPress={() => setAudience(item.value)}
                style={[styles.chip, audience === item.value && styles.chipActive]}
              >
                <Text style={[styles.chipText, audience === item.value && styles.chipTextActive]}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.footerHint}>Posting to: {audienceLabel}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function DraggableOverlay({
  overlay,
  previewSize,
  onSelect,
  onMove,
  onScale,
  onRemove,
}: {
  overlay: CreatorOverlay;
  previewSize: { width: number; height: number };
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
  onScale: (scale: number) => void;
  onRemove: () => void;
}) {
  const start = useRef({ x: overlay.x, y: overlay.y });
  const startScale = useRef(overlay.scale);
  const startDistance = useRef(0);
  const latestOverlay = useRef(overlay);
  const moved = useRef(false);
  latestOverlay.current = overlay;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_event, gesture) => (
        Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2 || _event.nativeEvent.touches.length > 1
      ),
      onPanResponderGrant: (event) => {
        moved.current = false;
        start.current = { x: latestOverlay.current.x, y: latestOverlay.current.y };
        startScale.current = latestOverlay.current.scale;
        startDistance.current = getTouchDistance(event.nativeEvent.touches);
        onSelect();
      },
      onPanResponderMove: (event, gesture) => {
        if (!previewSize.width || !previewSize.height) return;

        if (event.nativeEvent.touches.length > 1 && startDistance.current > 0) {
          moved.current = true;
          const distance = getTouchDistance(event.nativeEvent.touches);
          const nextScale = clamp(startScale.current * (distance / startDistance.current), MIN_OVERLAY_SCALE, MAX_OVERLAY_SCALE);
          onScale(Number(nextScale.toFixed(2)));
          return;
        }

        moved.current = true;
        const nextX = clamp(start.current.x + gesture.dx / previewSize.width, 0.02, 0.9);
        const nextY = clamp(start.current.y + gesture.dy / previewSize.height, 0.02, 0.9);
        onMove(Number(nextX.toFixed(4)), Number(nextY.toFixed(4)));
      },
      onPanResponderRelease: () => {
        if (!moved.current) onSelect();
        startDistance.current = 0;
      },
      onPanResponderTerminate: () => {
        startDistance.current = 0;
      },
    }),
  ).current;

  return (
    <Pressable
      {...panResponder.panHandlers}
      onLongPress={onRemove}
      style={[
        styles.overlay,
        overlay.isSelected && styles.overlaySelected,
        {
          left: previewSize.width ? overlay.x * previewSize.width : `${overlay.x * 100}%`,
          top: previewSize.height ? overlay.y * previewSize.height : `${overlay.y * 100}%`,
          transform: [{ scale: overlay.scale }, { rotate: `${overlay.rotation}deg` }],
        },
      ]}
    >
      <Text style={[
        overlay.type === 'text' ? styles.overlayText : styles.stickerText,
        overlay.type === 'text' && {
          color: overlay.style?.color ?? Colors.white,
          fontSize: overlay.style?.fontSize ?? 30,
          textAlign: overlay.style?.align ?? 'center',
        },
      ]}>
        {overlay.content}
      </Text>
    </Pressable>
  );
}

function getTouchDistance(touches: ReadonlyArray<{ pageX: number; pageY: number }>) {
  if (touches.length < 2) return 0;
  const [first, second] = touches;
  return Math.hypot(second.pageX - first.pageX, second.pageY - first.pageY);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#08090F' },
  header: { flexDirection: 'row', alignItems: 'center', padding: Spacing[4], gap: Spacing[3] },
  iconButton: { width: 40, height: 40, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  iconText: { color: Colors.white, fontSize: 26, lineHeight: 28, fontWeight: '700' },
  titleBlock: { flex: 1 },
  title: { color: Colors.white, fontSize: FontSize.lg, fontWeight: '900' },
  subtitle: { color: 'rgba(255,255,255,0.58)', fontSize: FontSize.xs, marginTop: 2, fontWeight: '700' },
  shareButton: { minWidth: 84, height: 40, borderRadius: Radius.full, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing[4] },
  shareText: { color: Colors.white, fontWeight: '900' },
  disabled: { opacity: 0.45 },
  disabledSoft: { opacity: 0.55 },
  preview: { flex: 1, marginHorizontal: Spacing[4], borderRadius: 18, overflow: 'hidden', backgroundColor: '#151620', position: 'relative' },
  previewImage: { width: '100%', height: '100%' },
  emptyPreview: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing[6] },
  emptyTitle: { color: Colors.white, fontSize: FontSize.xl, fontWeight: '900', textAlign: 'center' },
  emptyCopy: { color: 'rgba(255,255,255,0.62)', marginTop: Spacing[2], textAlign: 'center', lineHeight: 20 },
  slideBars: { position: 'absolute', top: Spacing[3], left: Spacing[3], right: Spacing[3], flexDirection: 'row', gap: 4 },
  slideBar: { flex: 1, height: 3, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.3)' },
  slideBarActive: { backgroundColor: Colors.white },
  videoBadge: { position: 'absolute', top: 24, right: 14, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  videoText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: '900' },
  overlay: { position: 'absolute', maxWidth: '78%', padding: 7, borderWidth: 1, borderColor: 'transparent', borderRadius: Radius.md },
  overlaySelected: { borderColor: 'rgba(255,255,255,0.94)', backgroundColor: 'rgba(0,0,0,0.12)' },
  overlayText: { color: Colors.white, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 6 },
  stickerText: { fontSize: 48, color: Colors.white, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.3)', textShadowRadius: 4 },
  controls: { maxHeight: 360, padding: Spacing[4] },
  thumbRow: { gap: Spacing[2], paddingBottom: Spacing[3] },
  thumb: { width: 58, height: 84, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: '#20212B', borderWidth: 2, borderColor: 'transparent', position: 'relative' },
  thumbActive: { borderColor: Colors.white },
  thumbImage: { width: '100%', height: '100%' },
  blankThumb: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#242532' },
  blankThumbText: { color: 'rgba(255,255,255,0.7)', fontSize: FontSize.xs, fontWeight: '900' },
  thumbNumber: { position: 'absolute', left: 4, bottom: 4, width: 19, height: 19, borderRadius: Radius.full, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  thumbNumberText: { color: Colors.white, fontSize: 10, fontWeight: '900' },
  removeSlideButton: { position: 'absolute', top: 3, right: 3, width: 20, height: 20, borderRadius: Radius.full, backgroundColor: 'rgba(0,0,0,0.62)', alignItems: 'center', justifyContent: 'center' },
  removeSlideText: { color: Colors.white, fontSize: 12, lineHeight: 14, fontWeight: '900' },
  addThumb: { width: 58, height: 84, borderRadius: Radius.md, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addThumbText: { color: Colors.white, fontSize: 28, lineHeight: 30, fontWeight: '500' },
  mediaRow: { flexDirection: 'row', gap: Spacing[3] },
  mediaButton: { flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: Radius.lg, paddingVertical: 13, alignItems: 'center' },
  mediaButtonText: { color: Colors.white, fontWeight: '900' },
  sectionTitle: { color: Colors.white, fontSize: FontSize.sm, fontWeight: '900', marginTop: Spacing[4], marginBottom: Spacing[2] },
  colorRow: { flexDirection: 'row', gap: Spacing[2], marginBottom: Spacing[2] },
  colorDot: { width: 28, height: 28, borderRadius: Radius.full, borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)' },
  colorDotActive: { borderColor: Colors.white },
  textRow: { flexDirection: 'row', gap: Spacing[2] },
  input: { flex: 1, minHeight: 44, borderRadius: Radius.lg, backgroundColor: Colors.white, paddingHorizontal: Spacing[3], color: Colors.textPrimary, fontWeight: '700' },
  addButton: { borderRadius: Radius.lg, backgroundColor: Colors.primary, paddingHorizontal: Spacing[4], alignItems: 'center', justifyContent: 'center' },
  addButtonText: { color: Colors.white, fontWeight: '900' },
  adjustRow: { marginTop: Spacing[3], flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  adjustLabel: { flex: 1, color: 'rgba(255,255,255,0.78)', fontSize: FontSize.xs, fontWeight: '900' },
  adjustButton: { width: 36, height: 36, borderRadius: Radius.full, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  adjustButtonText: { color: Colors.white, fontSize: 22, fontWeight: '900', lineHeight: 24 },
  scaleValue: { width: 44, textAlign: 'center', color: Colors.white, fontSize: FontSize.xs, fontWeight: '900' },
  deleteButton: { height: 36, borderRadius: Radius.full, paddingHorizontal: Spacing[3], backgroundColor: 'rgba(255,77,109,0.18)', alignItems: 'center', justifyContent: 'center' },
  deleteButtonText: { color: Colors.primary, fontSize: FontSize.xs, fontWeight: '900' },
  stickerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  stickerButton: { minWidth: 46, height: 46, borderRadius: Radius.lg, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing[2] },
  sticker: { fontSize: 24, color: Colors.white, fontWeight: '900' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing[2] },
  chip: { borderRadius: Radius.full, paddingHorizontal: 13, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.10)' },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { color: 'rgba(255,255,255,0.72)', fontWeight: '800' },
  chipTextActive: { color: Colors.white },
  footerHint: { color: 'rgba(255,255,255,0.54)', fontSize: FontSize.xs, marginVertical: Spacing[4], fontWeight: '700' },
});
