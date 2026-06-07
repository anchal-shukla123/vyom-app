import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, FontSize, Radius, Spacing } from '@/constants';
import type { RefundStatus, RefundTimelineEntry } from '@/types/refund';
import { REFUND_STATUS_LABELS } from '@/types/refund';

const FLOW_STEPS: RefundStatus[] = ['REQUESTED', 'UNDER_REVIEW', 'APPROVED', 'PROCESSING', 'COMPLETED'];

type Props = {
  timeline: RefundTimelineEntry[];
  currentStatus: RefundStatus;
};

export function RefundTimeline({ timeline, currentStatus }: Props) {
  const isRejected = currentStatus === 'REJECTED' || currentStatus === 'CANCELLED' || currentStatus === 'FAILED';
  const steps = isRejected
    ? (['REQUESTED', 'UNDER_REVIEW', currentStatus] as RefundStatus[])
    : currentStatus === 'PARTIAL_REFUND'
      ? [...FLOW_STEPS.slice(0, -1), 'PARTIAL_REFUND' as RefundStatus]
      : FLOW_STEPS;

  const reachedIndex = steps.findIndex((step) => step === currentStatus);
  const activeIndex = reachedIndex >= 0 ? reachedIndex : steps.length - 1;

  const entryFor = (status: string) =>
    [...timeline].reverse().find((entry) => entry.status === status);

  return (
    <View style={styles.container}>
      {steps.map((step, index) => {
        const done = index <= activeIndex;
        const entry = entryFor(step);
        return (
          <View key={step} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, done && styles.dotDone, isRejected && index === activeIndex && styles.dotRejected]} />
              {index < steps.length - 1 ? <View style={[styles.line, done && styles.lineDone]} /> : null}
            </View>
            <View style={styles.content}>
              <Text style={[styles.label, done && styles.labelDone]}>
                {REFUND_STATUS_LABELS[step as RefundStatus] ?? step}
              </Text>
              {entry?.note ? <Text style={styles.note}>{entry.note}</Text> : null}
              {entry?.at ? (
                <Text style={styles.time}>
                  {new Date(entry.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 0 },
  row: { flexDirection: 'row', gap: Spacing[4] },
  rail: { alignItems: 'center', width: 20 },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.border,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  dotDone: { backgroundColor: Colors.primary },
  dotRejected: { backgroundColor: Colors.error },
  line: { flex: 1, width: 2, backgroundColor: Colors.border, minHeight: 32 },
  lineDone: { backgroundColor: Colors.primary },
  content: { flex: 1, paddingBottom: Spacing[6] },
  label: { fontSize: FontSize.md, fontWeight: '600', color: Colors.textSecondary },
  labelDone: { color: Colors.textPrimary },
  note: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  time: { fontSize: FontSize.xs, color: Colors.textTertiary, marginTop: 4 },
});

export function RefundStatusBadge({ status }: { status: RefundStatus }) {
  const tone =
    status === 'COMPLETED' || status === 'PARTIAL_REFUND'
      ? 'success'
      : status === 'REJECTED' || status === 'FAILED' || status === 'CANCELLED'
        ? 'error'
        : status === 'APPROVED' || status === 'PROCESSING'
          ? 'info'
          : 'warning';

  const bg =
    tone === 'success'
      ? '#DCFCE7'
      : tone === 'error'
        ? '#FEE2E2'
        : tone === 'info'
          ? '#DBEAFE'
          : '#FEF3C7';

  const color =
    tone === 'success'
      ? '#166534'
      : tone === 'error'
        ? '#991B1B'
        : tone === 'info'
          ? '#1E40AF'
          : '#92400E';

  return (
    <View style={[badgeStyles.badge, { backgroundColor: bg }]}>
      <Text style={[badgeStyles.text, { color }]}>
        {REFUND_STATUS_LABELS[status] ?? status}
      </Text>
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing[2],
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  text: { fontSize: FontSize.xs, fontWeight: '700' },
});
