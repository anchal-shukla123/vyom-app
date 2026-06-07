import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FontSize, Radius, Spacing } from '@/constants';

interface Props {
  followers: number;
  products: number;
  sales: number;
  rating: number;
}

const formatCompact = (value: number) => {
  if (value >= 100000) return `${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return String(value);
};

export default function SellerStatsRow({ followers, products, sales, rating }: Props) {
  const stats = [
    { label: 'Followers', value: formatCompact(followers) },
    { label: 'Products', value: formatCompact(products) },
    { label: 'Sales', value: formatCompact(sales) },
    { label: 'Rating', value: Number(rating || 0).toFixed(1) },
  ];

  return (
    <View style={styles.row}>
      {stats.map((stat, index) => (
        <React.Fragment key={stat.label}>
          <View style={styles.stat}>
            <Text style={styles.value}>{stat.value}</Text>
            <Text style={styles.label}>{stat.label}</Text>
          </View>
          {index < stats.length - 1 ? <View style={styles.divider} /> : null}
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 74,
    backgroundColor: Colors.white,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gray100,
    marginHorizontal: Spacing[4],
    marginTop: Spacing[3],
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing[3],
  },
  value: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: '900',
  },
  label: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '800',
    marginTop: 3,
  },
  divider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.gray100,
  },
});
