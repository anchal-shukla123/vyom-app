import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import { SellerReview } from '@/types/seller.types';

interface Props {
  loading: boolean;
  reviews: SellerReview[];
}

export default function SellerReviewsList({ loading, reviews }: Props) {
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  if (!reviews.length) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>No product reviews yet.</Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {reviews.map((review) => (
        <View key={review.id} style={styles.card}>
          <View style={styles.row}>
            {review.reviewer_avatar ? (
              <Image source={{ uri: review.reviewer_avatar }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.fallback]}>
                <Text style={styles.fallbackText}>{review.reviewer_name?.[0]?.toUpperCase() ?? 'V'}</Text>
              </View>
            )}
            <View style={styles.copy}>
              <Text style={styles.name} numberOfLines={1}>{review.reviewer_name}</Text>
              <Text style={styles.meta} numberOfLines={1}>
                {Number(review.rating || 0).toFixed(1)} rating
                {review.product_name ? ` on ${review.product_name}` : ''}
              </Text>
            </View>
            <Text style={styles.date}>
              {new Date(review.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </Text>
          </View>
          {review.comment ? <Text style={styles.comment}>{review.comment}</Text> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: Spacing[4],
    gap: Spacing[3],
  },
  card: {
    padding: Spacing[4],
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray100,
    backgroundColor: Colors.white,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[3],
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryBg,
  },
  fallbackText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: '900',
  },
  copy: { flex: 1, minWidth: 0 },
  name: {
    color: Colors.textPrimary,
    fontSize: FontSize.base,
    fontWeight: '900',
  },
  meta: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '700',
    marginTop: 2,
  },
  date: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '800',
  },
  comment: {
    color: Colors.textSecondary,
    fontSize: FontSize.base,
    lineHeight: 22,
    marginTop: Spacing[3],
  },
  center: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[6],
  },
  empty: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    textAlign: 'center',
  },
});
